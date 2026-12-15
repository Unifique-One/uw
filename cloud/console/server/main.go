package main

import (
	"bytes"
	"context"
	"crypto/rand"
	"encoding/hex"
	"encoding/json"
	"fmt"
	"io"
	"log"
	"net/http"
	"net/url"
	"os"
	"sort"
	"strings"
	"sync"
	"time"

	"github.com/apache/cloud-go/v2/cloud"
	"github.com/redis/go-redis/v9"
)

var (
	sessions   = map[string]*Session{}
	sessionsMu sync.RWMutex
	redisClient *redis.Client
)

const sessionFile = "/var/lib/console-api/sessions.json"

func saveSessions() {
	sessionsMu.RLock()
	defer sessionsMu.RUnlock()
	data, err := json.Marshal(sessions)
	if err != nil {
		log.Printf("error marshaling sessions: %v", err)
		return
	}
	os.MkdirAll("/var/lib/console-api", 0755)
	if err := os.WriteFile(sessionFile, data, 0600); err != nil {
		log.Printf("error saving sessions: %v", err)
	}
}

func loadSessions() {
	data, err := os.ReadFile(sessionFile)
	if err != nil {
		if !os.IsNotExist(err) {
			log.Printf("error reading sessions file: %v", err)
		}
		return
	}
	sessionsMu.Lock()
	defer sessionsMu.Unlock()
	if err := json.Unmarshal(data, &sessions); err != nil {
		log.Printf("error unmarshaling sessions: %v", err)
	}
	log.Printf("loaded %d sessions from disk", len(sessions))
}

type Session struct {
	APIKey    string    `json:"api_key"`
	SecretKey string    `json:"secret_key"`
	APIURL    string    `json:"api_url"`
	Account   string    `json:"account"`
	DomainID  string    `json:"domain_id"`
	RoleType  string    `json:"role_type"`
	Created   time.Time `json:"created"`
}

func generateToken() string {
	b := make([]byte, 32)
	rand.Read(b)
	return hex.EncodeToString(b)
}

func respondJSON(w http.ResponseWriter, status int, data interface{}) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	json.NewEncoder(w).Encode(data)
}

func respondError(w http.ResponseWriter, status int, msg string) {
	respondJSON(w, status, map[string]string{"error": msg})
}

func getSession(r *http.Request) (*Session, error) {
	token := r.Header.Get("X-Session-Token")
	if token == "" {
		c, err := r.Cookie("session_token")
		if err == nil && c.Value != "" {
			token = c.Value
		}
	}
	if token == "" {
		return nil, fmt.Errorf("missing session token")
	}
	sessionsMu.RLock()
	s, ok := sessions[token]
	sessionsMu.RUnlock()
	if !ok {
		return nil, fmt.Errorf("invalid session token")
	}
	return s, nil
}

func cloudStackClient(s *Session) *cloud.CloudClient {
	return cloud.NewAsyncClient(s.APIURL, s.APIKey, s.SecretKey, false)
}

// --- Handlers ---

type LoginRequest struct {
	Username  string `json:"username"`
	Password  string `json:"password"`
	Domain    string `json:"domain"`
}

func handleLogin(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodPost {
		respondError(w, 405, "method not allowed")
		return
	}
	var req LoginRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		respondError(w, 400, "invalid request body")
		return
	}
	if req.Username == "" || req.Password == "" {
		respondError(w, 400, "username and password are required")
		return
	}

	username := req.Username

	apiURL := os.Getenv("CLOUDSTACK_API_URL")
		if apiURL == "" {
			respondError(w, 500, "CLOUDSTACK_API_URL not configured on server")
			return
		}
		formData := url.Values{
			"command":  {"login"},
			"username": {req.Username},
			"password": {req.Password},
			"response": {"json"},
		}
		if req.Domain != "" {
			formData.Set("domain", req.Domain)
		}
		resp, err := http.PostForm(apiURL, formData)
		if err != nil {
			respondError(w, 502, "cloud login failed")
			return
		}
		defer resp.Body.Close()
		var loginResult map[string]interface{}
		if err := json.NewDecoder(resp.Body).Decode(&loginResult); err != nil {
			respondError(w, 502, "cloud login error")
			return
		}
		loginResp, ok := loginResult["loginresponse"]
		if !ok {
			respondError(w, 502, "unexpected login format")
			return
		}
		loginData, ok := loginResp.(map[string]interface{})
		if !ok {
			respondError(w, 502, "unexpected login format")
			return
		}
		if _, hasErr := loginData["errorcode"]; hasErr {
			errText := ""
			if et, ok := loginData["errortext"]; ok {
				errText = fmt.Sprintf("%v", et)
			}
			respondError(w, 401, fmt.Sprintf("authentication failed: %s", errText))
			return
		}
		if u, ok := loginData["username"]; ok {
			username = fmt.Sprintf("%v", u)
		}
		account := ""
		if a, ok := loginData["account"]; ok {
			account = fmt.Sprintf("%v", a)
		}
		domainID := ""
		if d, ok := loginData["domainid"]; ok {
			domainID = fmt.Sprintf("%v", d)
		}
		roleType := "User"
		if t, ok := loginData["type"]; ok {
			userType := fmt.Sprintf("%v", t)
			if userType == "1" || userType == "2" {
				roleType = "Admin"
			}
		}
		serverAPIKey := os.Getenv("CLOUDSTACK_API_KEY")
		serverSecretKey := os.Getenv("CLOUDSTACK_SECRET_KEY")
		token := generateToken()
		sessionsMu.Lock()
		sessions[token] = &Session{
			APIKey:    serverAPIKey,
			SecretKey: serverSecretKey,
			APIURL:    apiURL,
			Account:   account,
			DomainID:  domainID,
			RoleType:  roleType,
			Created:   time.Now(),
		}
		sessionsMu.Unlock()
		go saveSessions()
		http.SetCookie(w, &http.Cookie{
			Name:     "session_token",
			Value:    token,
			Path:     "/",
			HttpOnly: true,
			Secure:   true,
			SameSite: http.SameSiteLaxMode,
			MaxAge:   86400,
		})
		respondJSON(w, 200, map[string]interface{}{
			"token":    token,
			"username": username,
			"authType": "cloud",
		})
}

func handleLogout(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodPost {
		respondError(w, 405, "method not allowed")
		return
	}
	token := r.Header.Get("X-Session-Token")
	if token == "" {
		c, err := r.Cookie("session_token")
		if err == nil && c.Value != "" {
			token = c.Value
		}
	}
	if token != "" {
		sessionsMu.Lock()
		delete(sessions, token)
		sessionsMu.Unlock()
		go saveSessions()
	}
	http.SetCookie(w, &http.Cookie{
		Name:     "session_token",
		Value:    "",
		Path:     "/",
		HttpOnly: true,
		Secure:   true,
		SameSite: http.SameSiteLaxMode,
		MaxAge:   -1,
	})
	respondJSON(w, 200, map[string]string{"status": "ok"})
}

type scoper interface {
	SetAccount(string)
	SetDomainid(string)
}

func scopeAccount(p scoper, s *Session) {
	if s.RoleType != "Admin" && s.Account != "" {
		p.SetAccount(s.Account)
		if s.DomainID != "" {
			p.SetDomainid(s.DomainID)
		}
	}
}

func handleSignup(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodPost {
		respondError(w, 405, "method not allowed")
		return
	}
	var req struct {
		Name     string `json:"name"`
		Email    string `json:"email"`
		Username string `json:"username"`
		Password string `json:"password"`
		Ref      string `json:"ref"`
	}
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		respondError(w, 400, "invalid request body")
		return
	}
	if req.Username == "" || req.Password == "" || req.Email == "" {
		respondError(w, 400, "username, password and email are required")
		return
	}

	apiURL := os.Getenv("CLOUDSTACK_API_URL")
	apiKey := os.Getenv("CLOUDSTACK_API_KEY")
	secretKey := os.Getenv("CLOUDSTACK_SECRET_KEY")
	if apiURL == "" || apiKey == "" || secretKey == "" {
		respondError(w, 500, "cloud not configured")
		return
	}

	cs := cloud.NewAsyncClient(apiURL, apiKey, secretKey, false)
	account := cs.Account.NewCreateAccountParams(req.Email, req.Username+".user", req.Username, "password", req.Username)
	_, err := cs.Account.CreateAccount(account)
	if err != nil {
		respondError(w, 502, fmt.Sprintf("failed to create account: %v", err))
		return
	}
	respondJSON(w, 201, map[string]interface{}{
		"success": true,
	})
}

func handleListInstances(w http.ResponseWriter, r *http.Request) {
	s, err := getSession(r)
	if err != nil {
		respondError(w, 401, err.Error())
		return
	}
	cacheKey := fmt.Sprintf("instances:%s:%s", s.RoleType, s.Account)
	ctx := r.Context()
	if cached, ok := cacheGet(ctx, cacheKey); ok {
		respondJSON(w, 200, json.RawMessage(cached))
		return
	}
	cs := cloudStackClient(s)
	p := cs.VirtualMachine.NewListVirtualMachinesParams()
	p.SetListall(true)
	scopeAccount(p, s)
	resp, err := cs.VirtualMachine.ListVirtualMachines(p)
	if err != nil {
		respondError(w, 502, fmt.Sprintf("Cloud error: %v", err))
		return
	}
	type vmResp struct {
		ID       string `json:"id"`
		Name     string `json:"name"`
		State    string `json:"state"`
		IP       string `json:"ip"`
		VPC      string `json:"vpc"`
		Offering string `json:"offering"`
		CPU      int    `json:"cpu"`
		RAM      int    `json:"ram"`
		Created  string `json:"created"`
		OS       string `json:"os"`
		ZoneID   string `json:"zoneId"`
		Group    string `json:"group"`
	}
	vms := make([]vmResp, 0, len(resp.VirtualMachines))
	for _, vm := range resp.VirtualMachines {
		ip := ""
		if len(vm.Nic) > 0 {
			ip = vm.Nic[0].Ipaddress
		}
		osType := "linux"
		if strings.Contains(strings.ToLower(vm.Osdisplayname), "windows") {
			osType = "windows"
		}
		vpcName := ""
		if len(vm.Nic) > 0 {
			vpcName = vm.Nic[0].Vpcname
		}
		vms = append(vms, vmResp{
			ID:       vm.Id,
			Name:     vm.Displayname,
			State:    vm.State,
			IP:       ip,
			VPC:      vpcName,
			Offering: vm.Serviceofferingname,
			CPU:      vm.Cpunumber,
			RAM:      vm.Memory,
			Created:  vm.Created,
			OS:       osType,
			ZoneID:   vm.Zoneid,
			Group:    vm.Group,
		})
	}
	result := map[string]interface{}{
		"count": resp.Count,
		"items": vms,
	}
	cacheSet(ctx, cacheKey, result, 30*time.Second)
	respondJSON(w, 200, result)
}

func handleInstanceAction(w http.ResponseWriter, r *http.Request, action string) {
	s, err := getSession(r)
	if err != nil {
		respondError(w, 401, err.Error())
		return
	}
	parts := strings.Split(r.URL.Path, "/")
	if len(parts) < 5 {
		respondError(w, 400, "missing instance id")
		return
	}
	id := parts[4]
	cs := cloudStackClient(s)
	switch action {
	case "start":
		p := cs.VirtualMachine.NewStartVirtualMachineParams(id)
		_, err = cs.VirtualMachine.StartVirtualMachine(p)
	case "stop":
		p := cs.VirtualMachine.NewStopVirtualMachineParams(id)
		_, err = cs.VirtualMachine.StopVirtualMachine(p)
	case "reboot":
		p := cs.VirtualMachine.NewRebootVirtualMachineParams(id)
		_, err = cs.VirtualMachine.RebootVirtualMachine(p)
	case "destroy":
		p := cs.VirtualMachine.NewDestroyVirtualMachineParams(id)
		_, err = cs.VirtualMachine.DestroyVirtualMachine(p)
	default:
		respondError(w, 400, "invalid action: "+action)
		return
	}
	if err != nil {
		respondError(w, 502, fmt.Sprintf("Cloud error: %v", err))
		return
	}
	respondJSON(w, 200, map[string]string{"status": "ok", "action": action, "id": id})
}

func handleUpdateInstanceGroup(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodPut && r.Method != http.MethodPost {
		respondError(w, 405, "method not allowed")
		return
	}
	s, err := getSession(r)
	if err != nil {
		respondError(w, 401, err.Error())
		return
	}
	parts := strings.Split(r.URL.Path, "/")
	if len(parts) < 6 {
		respondError(w, 400, "missing instance id")
		return
	}
	id := parts[5]
	var req struct {
		Group string `json:"group"`
	}
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		respondError(w, 400, "invalid request body")
		return
	}
	cs := cloudStackClient(s)
	p := cs.VirtualMachine.NewUpdateVirtualMachineParams(id)
	if req.Group != "" {
		p.SetGroup(req.Group)
	}
	_, err = cs.VirtualMachine.UpdateVirtualMachine(p)
	if err != nil {
		respondError(w, 502, fmt.Sprintf("Cloud error: %v", err))
		return
	}
	respondJSON(w, 200, map[string]string{"status": "ok", "id": id, "group": req.Group})
}

func handleListGroups(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodGet {
		respondError(w, 405, "method not allowed")
		return
	}
	s, err := getSession(r)
	if err != nil {
		respondError(w, 401, err.Error())
		return
	}
	cs := cloudStackClient(s)
	p := cs.VirtualMachine.NewListVirtualMachinesParams()
	p.SetListall(true)
	scopeAccount(p, s)
	resp, err := cs.VirtualMachine.ListVirtualMachines(p)
	if err != nil {
		respondError(w, 502, fmt.Sprintf("Cloud error: %v", err))
		return
	}
	groupsSet := make(map[string]bool)
	for _, vm := range resp.VirtualMachines {
		if vm.Group != "" {
			groupsSet[vm.Group] = true
		}
	}
	groups := make([]string, 0, len(groupsSet))
	for g := range groupsSet {
		groups = append(groups, g)
	}
	sort.Strings(groups)
	respondJSON(w, 200, map[string]interface{}{
		"count": len(groups),
		"items": groups,
	})
}

func handleListVPCs(w http.ResponseWriter, r *http.Request) {
	s, err := getSession(r)
	if err != nil {
		respondError(w, 401, err.Error())
		return
	}
	cacheKey := fmt.Sprintf("vpcs:%s:%s", s.RoleType, s.Account)
	ctx := r.Context()
	if cached, ok := cacheGet(ctx, cacheKey); ok {
		respondJSON(w, 200, json.RawMessage(cached))
		return
	}
	cs := cloudStackClient(s)
	p := cs.VPC.NewListVPCsParams()
	p.SetListall(true)
	scopeAccount(p, s)
	resp, err := cs.VPC.ListVPCs(p)
	if err != nil {
		respondError(w, 502, fmt.Sprintf("Cloud error: %v", err))
		return
	}
	type vpcResp struct {
		ID      string `json:"id"`
		Name    string `json:"name"`
		CIDR    string `json:"cidr"`
		State   string `json:"state"`
		VpcName string `json:"vpcName"`
		Zone    string `json:"zone"`
	}
	vpcs := make([]vpcResp, 0, len(resp.VPCs))
	for _, v := range resp.VPCs {
		vpcs = append(vpcs, vpcResp{
			ID:      v.Id,
			Name:    v.Name,
			CIDR:    v.Cidr,
			State:   v.State,
			VpcName: v.Displaytext,
			Zone:    v.Zonename,
		})
	}
	result := map[string]interface{}{
		"count": resp.Count,
		"items": vpcs,
	}
	cacheSet(ctx, cacheKey, result, 30*time.Second)
	respondJSON(w, 200, result)
}

func handleListVolumes(w http.ResponseWriter, r *http.Request) {
	s, err := getSession(r)
	if err != nil {
		respondError(w, 401, err.Error())
		return
	}
	cacheKey := fmt.Sprintf("volumes:%s:%s", s.RoleType, s.Account)
	ctx := r.Context()
	if cached, ok := cacheGet(ctx, cacheKey); ok {
		respondJSON(w, 200, json.RawMessage(cached))
		return
	}
	cs := cloudStackClient(s)
	p := cs.Volume.NewListVolumesParams()
	p.SetListall(true)
	scopeAccount(p, s)
	resp, err := cs.Volume.ListVolumes(p)
	if err != nil {
		respondError(w, 502, fmt.Sprintf("Cloud error: %v", err))
		return
	}
	type volResp struct {
		ID     string `json:"id"`
		Name   string `json:"name"`
		Size   int    `json:"size"`
		Type   string `json:"type"`
		State  string `json:"state"`
		VMId   string `json:"vmId,omitempty"`
		VMName string `json:"vmName,omitempty"`
	}
	vols := make([]volResp, 0, len(resp.Volumes))
	for _, v := range resp.Volumes {
		vmName := v.Vmname
		volType := "HDD"
		if strings.Contains(strings.ToUpper(v.Diskofferingname), "SSD") {
			volType = "SSD"
		}
		sizeGB := v.Size / (1024 * 1024 * 1024)
		if sizeGB == 0 && v.Size > 0 {
			sizeGB = 1
		}
		vols = append(vols, volResp{
			ID:     v.Id,
			Name:   v.Name,
			Size:   int(sizeGB),
			Type:   volType,
			State:  v.State,
			VMId:   v.Virtualmachineid,
			VMName: vmName,
		})
	}
	result := map[string]interface{}{
		"count": resp.Count,
		"items": vols,
	}
	cacheSet(ctx, cacheKey, result, 30*time.Second)
	respondJSON(w, 200, result)
}

func handleCreateVolume(w http.ResponseWriter, r *http.Request) {
	s, err := getSession(r)
	if err != nil {
		respondError(w, 401, err.Error())
		return
	}
	var req struct {
		Name         string `json:"name"`
		DiskOfferingID string `json:"diskOfferingId"`
		ZoneID       string `json:"zoneId"`
	}
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		respondError(w, 400, "invalid request body")
		return
	}
	cs := cloudStackClient(s)

	// If disk offering not provided, pick the first available custom offering
	diskOfferingID := req.DiskOfferingID
	if diskOfferingID == "" {
		listParams := cs.DiskOffering.NewListDiskOfferingsParams()
		listParams.SetListall(true)
		listParams.SetDomainid(s.DomainID)
		if diskResp, diskErr := cs.DiskOffering.ListDiskOfferings(listParams); diskErr == nil && diskResp.Count > 0 {
			diskOfferingID = diskResp.DiskOfferings[0].Id
		}
	}

	p := cs.Volume.NewCreateVolumeParams()
	p.SetName(req.Name)
	if diskOfferingID != "" {
		p.SetDiskofferingid(diskOfferingID)
	}
	if req.ZoneID != "" {
		p.SetZoneid(req.ZoneID)
	}
	scopeAccount(p, s)
	resp, err := cs.Volume.CreateVolume(p)
	if err != nil {
		respondError(w, 502, fmt.Sprintf("Cloud error: %v", err))
		return
	}
	respondJSON(w, 200, map[string]interface{}{
		"id":   resp.Id,
		"name": resp.Name,
	})
}

func handleCreateVPC(w http.ResponseWriter, r *http.Request) {
	s, err := getSession(r)
	if err != nil {
		respondError(w, 401, err.Error())
		return
	}
	var req struct {
		Name    string `json:"name"`
		DisplayText string `json:"displayText"`
		CIDR    string `json:"cidr"`
		ZoneID  string `json:"zoneId"`
		VPCOfferingID string `json:"vpcOfferingId"`
	}
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		respondError(w, 400, "invalid request body")
		return
	}
	cs := cloudStackClient(s)
	p := cs.VPC.NewCreateVPCParams(req.CIDR, req.DisplayText, req.Name, req.VPCOfferingID, req.ZoneID)
	scopeAccount(p, s)
	resp, err := cs.VPC.CreateVPC(p)
	if err != nil {
		respondError(w, 502, fmt.Sprintf("Cloud error: %v", err))
		return
	}
	respondJSON(w, 200, map[string]interface{}{
		"id":   resp.Id,
		"name": resp.Name,
	})
}

func handleCreateNetwork(w http.ResponseWriter, r *http.Request) {
	s, err := getSession(r)
	if err != nil {
		respondError(w, 401, err.Error())
		return
	}
	var req struct {
		Name        string `json:"name"`
		DisplayText string `json:"displayText"`
		ZoneID      string `json:"zoneId"`
		NetworkOfferingID string `json:"networkOfferingId"`
		VPCID       string `json:"vpcId"`
		Gateway     string `json:"gateway"`
		Netmask     string `json:"netmask"`
	}
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		respondError(w, 400, "invalid request body")
		return
	}
	cs := cloudStackClient(s)
	p := cs.Network.NewCreateNetworkParams(req.Name, req.NetworkOfferingID, req.ZoneID)
	p.SetDisplaytext(req.DisplayText)
	if req.VPCID != "" {
		p.SetVpcid(req.VPCID)
	}
	if req.Gateway != "" {
		p.SetGateway(req.Gateway)
	}
	if req.Netmask != "" {
		p.SetNetmask(req.Netmask)
	}
	scopeAccount(p, s)
	resp, err := cs.Network.CreateNetwork(p)
	if err != nil {
		respondError(w, 502, fmt.Sprintf("Cloud error: %v", err))
		return
	}
	respondJSON(w, 200, map[string]interface{}{
		"id":   resp.Id,
		"name": resp.Name,
	})
}

func handleCreateFirewallRule(w http.ResponseWriter, r *http.Request) {
	s, err := getSession(r)
	if err != nil {
		respondError(w, 401, err.Error())
		return
	}
	var req struct {
		Protocol  string `json:"protocol"`
		StartPort int    `json:"startPort"`
		EndPort   int    `json:"endPort"`
		CIDRList  string `json:"cidrList"`
	}
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		respondError(w, 400, "invalid request body")
		return
	}
	cs := cloudStackClient(s)
	p := cs.Firewall.NewCreateFirewallRuleParams("", req.Protocol)
	p.SetCidrlist([]string{req.CIDRList})
	p.SetStartport(req.StartPort)
	p.SetEndport(req.EndPort)
	resp, err := cs.Firewall.CreateFirewallRule(p)
	if err != nil {
		respondError(w, 502, fmt.Sprintf("Cloud error: %v", err))
		return
	}
	respondJSON(w, 200, map[string]interface{}{
		"id":   resp.Id,
		"name": resp.Cidrlist,
	})
}

func handleListProjects(w http.ResponseWriter, r *http.Request) {
	s, err := getSession(r)
	if err != nil {
		respondError(w, 401, err.Error())
		return
	}
	cacheKey := fmt.Sprintf("projects:%s:%s", s.RoleType, s.Account)
	ctx := r.Context()
	if cached, ok := cacheGet(ctx, cacheKey); ok {
		respondJSON(w, 200, json.RawMessage(cached))
		return
	}
	cs := cloudStackClient(s)
	p := cs.Project.NewListProjectsParams()
	p.SetListall(true)
	scopeAccount(p, s)
	resp, err := cs.Project.ListProjects(p)
	if err != nil {
		respondError(w, 502, fmt.Sprintf("Cloud error: %v", err))
		return
	}
	type projResp struct {
		ID            string `json:"id"`
		Name          string `json:"name"`
		Description   string `json:"description"`
		Status        string `json:"status"`
		AccountID     string `json:"accountId"`
		Domain        string `json:"domain"`
		ResourceCount int    `json:"resourceCount"`
	}
	projects := make([]projResp, 0, len(resp.Projects))
	for _, p := range resp.Projects {
		status := "suspended"
		if p.State == "Active" {
			status = "active"
		}
		projects = append(projects, projResp{
			ID:            p.Id,
			Name:          p.Name,
			Description:   p.Displaytext,
			Status:        status,
			AccountID:     p.Projectaccountname,
			Domain:        p.Domain,
			ResourceCount: int(p.Vmtotal + p.Templatetotal + p.Volumetotal),
		})
	}
	result := map[string]interface{}{
		"count": resp.Count,
		"items": projects,
	}
	cacheSet(ctx, cacheKey, result, 30*time.Second)
	respondJSON(w, 200, result)
}

func handleCreateProject(w http.ResponseWriter, r *http.Request) {
	s, err := getSession(r)
	if err != nil {
		respondError(w, 401, err.Error())
		return
	}
	var req struct {
		Name        string `json:"name"`
		DisplayText string `json:"displayText"`
	}
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		respondError(w, 400, "invalid request body")
		return
	}
	cs := cloudStackClient(s)
	p := cs.Project.NewCreateProjectParams(req.Name, req.DisplayText)
	scopeAccount(p, s)
	resp, err := cs.Project.CreateProject(p)
	if err != nil {
		respondError(w, 502, fmt.Sprintf("Cloud error: %v", err))
		return
	}
	respondJSON(w, 200, map[string]interface{}{
		"id":   resp.Id,
		"name": resp.Name,
	})
}

func handleListZones(w http.ResponseWriter, r *http.Request) {
	s, err := getSession(r)
	if err != nil {
		respondError(w, 401, err.Error())
		return
	}
	cs := cloudStackClient(s)
	p := cs.Zone.NewListZonesParams()
	p.SetAvailable(true)
	resp, err := cs.Zone.ListZones(p)
	if err != nil {
		respondError(w, 502, fmt.Sprintf("Cloud error: %v", err))
		return
	}
	type zoneResp struct {
		ID                    string `json:"id"`
		Name                  string `json:"name"`
		NetworkType           string `json:"networkType"`
		SecurityGroupsEnabled bool   `json:"securityGroupsEnabled"`
	}
	zones := make([]zoneResp, 0, len(resp.Zones))
	for _, z := range resp.Zones {
		zones = append(zones, zoneResp{
			ID:                    z.Id,
			Name:                  z.Name,
			NetworkType:           z.Networktype,
			SecurityGroupsEnabled: z.Securitygroupsenabled,
		})
	}
	respondJSON(w, 200, map[string]interface{}{
		"count": resp.Count,
		"items": zones,
	})
}

func handleListSSHKeys(w http.ResponseWriter, r *http.Request) {
	s, err := getSession(r)
	if err != nil {
		respondError(w, 401, err.Error())
		return
	}
	cs := cloudStackClient(s)
	p := cs.SSH.NewListSSHKeyPairsParams()
	scopeAccount(p, s)
	resp, err := cs.SSH.ListSSHKeyPairs(p)
	if err != nil {
		respondError(w, 502, fmt.Sprintf("Cloud error: %v", err))
		return
	}
	type keyResp struct {
		Name        string `json:"name"`
		Fingerprint string `json:"fingerprint"`
		Created     string `json:"created"`
	}
	keys := make([]keyResp, 0, len(resp.SSHKeyPairs))
	for _, k := range resp.SSHKeyPairs {
		keys = append(keys, keyResp{
			Name:        k.Name,
			Fingerprint: k.Fingerprint,
			Created:     "",
		})
	}
	respondJSON(w, 200, map[string]interface{}{
		"count": resp.Count,
		"items": keys,
	})
}

func handleRegisterSSHKey(w http.ResponseWriter, r *http.Request) {
	s, err := getSession(r)
	if err != nil {
		respondError(w, 401, err.Error())
		return
	}
	var req struct {
		Name      string `json:"name"`
		PublicKey string `json:"publicKey"`
	}
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		respondError(w, 400, "invalid request body")
		return
	}
	cs := cloudStackClient(s)
	p := cs.SSH.NewRegisterSSHKeyPairParams(req.Name, req.PublicKey)
	_, err = cs.SSH.RegisterSSHKeyPair(p)
	if err != nil {
		respondError(w, 502, fmt.Sprintf("Cloud error: %v", err))
		return
	}
	respondJSON(w, 200, map[string]string{"status": "ok"})
}

func handleDeleteSSHKey(w http.ResponseWriter, r *http.Request) {
	s, err := getSession(r)
	if err != nil {
		respondError(w, 401, err.Error())
		return
	}
	parts := strings.Split(r.URL.Path, "/")
	if len(parts) < 5 {
		respondError(w, 400, "missing key name")
		return
	}
	name := parts[4]
	cs := cloudStackClient(s)
	p := cs.SSH.NewDeleteSSHKeyPairParams(name)
	_, err = cs.SSH.DeleteSSHKeyPair(p)
	if err != nil {
		respondError(w, 502, fmt.Sprintf("Cloud error: %v", err))
		return
	}
	respondJSON(w, 200, map[string]string{"status": "ok"})
}

func handleListServiceOfferings(w http.ResponseWriter, r *http.Request) {
	s, err := getSession(r)
	if err != nil {
		respondError(w, 401, err.Error())
		return
	}
	cacheKey := "serviceofferings:global"
	ctx := r.Context()
	if cached, ok := cacheGet(ctx, cacheKey); ok {
		respondJSON(w, 200, json.RawMessage(cached))
		return
	}
	cs := cloudStackClient(s)
	p := cs.ServiceOffering.NewListServiceOfferingsParams()
	resp, err := cs.ServiceOffering.ListServiceOfferings(p)
	if err != nil {
		respondError(w, 502, fmt.Sprintf("Cloud error: %v", err))
		return
	}
	type offResp struct {
		ID              string `json:"id"`
		Name            string `json:"name"`
		DisplayText     string `json:"displayText"`
		CPUNumber       int    `json:"cpuNumber"`
		CPUSpeed        int    `json:"cpuSpeed"`
		Memory          int    `json:"memory"`
		ProvisioningType string `json:"provisioningType"`
	}
	offerings := make([]offResp, 0, len(resp.ServiceOfferings))
	for _, o := range resp.ServiceOfferings {
		offerings = append(offerings, offResp{
			ID:              o.Id,
			Name:            o.Name,
			DisplayText:     o.Displaytext,
			CPUNumber:       o.Cpunumber,
			CPUSpeed:        o.Cpuspeed,
			Memory:          o.Memory,
			ProvisioningType: o.Provisioningtype,
		})
	}
	result := map[string]interface{}{
		"count": resp.Count,
		"items": offerings,
	}
	cacheSet(ctx, cacheKey, result, 60*time.Second)
	respondJSON(w, 200, result)
}

func handleListVPCOfferings(w http.ResponseWriter, r *http.Request) {
	s, err := getSession(r)
	if err != nil {
		respondError(w, 401, err.Error())
		return
	}
	cacheKey := "vpcofferings:global"
	ctx := r.Context()
	if cached, ok := cacheGet(ctx, cacheKey); ok {
		respondJSON(w, 200, json.RawMessage(cached))
		return
	}
	cs := cloudStackClient(s)
	p := cs.VPC.NewListVPCOfferingsParams()
	resp, err := cs.VPC.ListVPCOfferings(p)
	if err != nil {
		respondError(w, 502, fmt.Sprintf("Cloud error: %v", err))
		return
	}
	type offResp struct {
		ID          string `json:"id"`
		Name        string `json:"name"`
		DisplayText string `json:"displayText"`
		State       string `json:"state"`
	}
	offerings := make([]offResp, 0, len(resp.VPCOfferings))
	for _, o := range resp.VPCOfferings {
		offerings = append(offerings, offResp{
			ID:          o.Id,
			Name:        o.Name,
			DisplayText: o.Displaytext,
			State:       o.State,
		})
	}
	result := map[string]interface{}{
		"count": resp.Count,
		"items": offerings,
	}
	cacheSet(ctx, cacheKey, result, 60*time.Second)
	respondJSON(w, 200, result)
}

func handleListNetworkOfferings(w http.ResponseWriter, r *http.Request) {
	s, err := getSession(r)
	if err != nil {
		respondError(w, 401, err.Error())
		return
	}
	cacheKey := "networkofferings:global"
	ctx := r.Context()
	if cached, ok := cacheGet(ctx, cacheKey); ok {
		respondJSON(w, 200, json.RawMessage(cached))
		return
	}
	cs := cloudStackClient(s)
	p := cs.NetworkOffering.NewListNetworkOfferingsParams()
	resp, err := cs.NetworkOffering.ListNetworkOfferings(p)
	if err != nil {
		respondError(w, 502, fmt.Sprintf("Cloud error: %v", err))
		return
	}
	type offResp struct {
		ID          string `json:"id"`
		Name        string `json:"name"`
		DisplayText string `json:"displayText"`
		State       string `json:"state"`
		TrafficType string `json:"trafficType"`
		GuestIPType string `json:"guestIpType"`
	}
	offerings := make([]offResp, 0, len(resp.NetworkOfferings))
	for _, o := range resp.NetworkOfferings {
		offerings = append(offerings, offResp{
			ID:          o.Id,
			Name:        o.Name,
			DisplayText: o.Displaytext,
			State:       o.State,
			TrafficType: o.Traffictype,
			GuestIPType: o.Guestiptype,
		})
	}
	result := map[string]interface{}{
		"count": resp.Count,
		"items": offerings,
	}
	cacheSet(ctx, cacheKey, result, 60*time.Second)
	respondJSON(w, 200, result)
}

func handleListDiskOfferings(w http.ResponseWriter, r *http.Request) {
	s, err := getSession(r)
	if err != nil {
		respondError(w, 401, err.Error())
		return
	}
	cacheKey := "diskofferings:global"
	ctx := r.Context()
	if cached, ok := cacheGet(ctx, cacheKey); ok {
		respondJSON(w, 200, json.RawMessage(cached))
		return
	}
	cs := cloudStackClient(s)
	p := cs.DiskOffering.NewListDiskOfferingsParams()
	resp, err := cs.DiskOffering.ListDiskOfferings(p)
	if err != nil {
		respondError(w, 502, fmt.Sprintf("Cloud error: %v", err))
		return
	}
	type offResp struct {
		ID          string `json:"id"`
		Name        string `json:"name"`
		DisplayText string `json:"displayText"`
		DiskSize    int64  `json:"diskSize"`
		ProvisioningType string `json:"provisioningType"`
		StorageType string `json:"storageType"`
	}
	offerings := make([]offResp, 0, len(resp.DiskOfferings))
	for _, o := range resp.DiskOfferings {
		offerings = append(offerings, offResp{
			ID:          o.Id,
			Name:        o.Name,
			DisplayText: o.Displaytext,
			DiskSize:    o.Disksize,
			ProvisioningType: o.Provisioningtype,
			StorageType: o.Storagetype,
		})
	}
	result := map[string]interface{}{
		"count": resp.Count,
		"items": offerings,
	}
	cacheSet(ctx, cacheKey, result, 60*time.Second)
	respondJSON(w, 200, result)
}

func handleResetPassword(w http.ResponseWriter, r *http.Request) {
	s, err := getSession(r)
	if err != nil {
		respondError(w, 401, err.Error())
		return
	}
	parts := strings.Split(r.URL.Path, "/")
	if len(parts) < 5 {
		respondError(w, 400, "missing instance id")
		return
	}
	id := parts[4]
	cs := cloudStackClient(s)
	p := cs.VirtualMachine.NewResetPasswordForVirtualMachineParams(id)
	resp, err := cs.VirtualMachine.ResetPasswordForVirtualMachine(p)
	if err != nil {
		respondError(w, 502, fmt.Sprintf("Cloud error: %v", err))
		return
	}
	respondJSON(w, 200, map[string]string{
		"password": resp.Password,
	})
}

func handleResizeInstance(w http.ResponseWriter, r *http.Request) {
	s, err := getSession(r)
	if err != nil {
		respondError(w, 401, err.Error())
		return
	}
	parts := strings.Split(r.URL.Path, "/")
	if len(parts) < 5 {
		respondError(w, 400, "missing instance id")
		return
	}
	id := parts[4]
	var req struct {
		ServiceOfferingID string `json:"serviceOfferingId"`
	}
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		respondError(w, 400, "invalid request body")
		return
	}
	cs := cloudStackClient(s)
	p := cs.VirtualMachine.NewScaleVirtualMachineParams(id, req.ServiceOfferingID)
	_, err = cs.VirtualMachine.ScaleVirtualMachine(p)
	if err != nil {
		respondError(w, 502, fmt.Sprintf("Cloud error: %v", err))
		return
	}
	respondJSON(w, 200, map[string]string{"status": "ok"})
}

func handleListFirewallRules(w http.ResponseWriter, r *http.Request) {
	s, err := getSession(r)
	if err != nil {
		respondError(w, 401, err.Error())
		return
	}
	cs := cloudStackClient(s)
	p := cs.Firewall.NewListFirewallRulesParams()
	p.SetListall(true)
	resp, err := cs.Firewall.ListFirewallRules(p)
	if err != nil {
		respondError(w, 502, fmt.Sprintf("Cloud error: %v", err))
		return
	}
	type fwResp struct {
		ID         string `json:"id"`
		Protocol   string `json:"protocol"`
		Port       string `json:"port"`
		SourceCIDR string `json:"sourceCidr"`
		DestCIDR   string `json:"destCidr"`
		State      string `json:"state"`
	}
	rules := make([]fwResp, 0, len(resp.FirewallRules))
	for _, r := range resp.FirewallRules {
		port := ""
		if r.Startport != 0 {
			if r.Endport != 0 && r.Endport != r.Startport {
				port = fmt.Sprintf("%d-%d", r.Startport, r.Endport)
			} else {
				port = fmt.Sprintf("%d", r.Startport)
			}
		}
		state := "Inactive"
		if r.State == "Active" {
			state = "Active"
		}
		rules = append(rules, fwResp{
			ID:         r.Id,
			Protocol:   r.Protocol,
			Port:       port,
			SourceCIDR: r.Cidrlist,
			DestCIDR:   r.Destcidrlist,
			State:      state,
		})
	}
	respondJSON(w, 200, map[string]interface{}{
		"count": resp.Count,
		"items": rules,
	})
}

func handleListNetworks(w http.ResponseWriter, r *http.Request) {
	s, err := getSession(r)
	if err != nil {
		respondError(w, 401, err.Error())
		return
	}
	cacheKey := fmt.Sprintf("networks:%s:%s", s.RoleType, s.Account)
	ctx := r.Context()
	if cached, ok := cacheGet(ctx, cacheKey); ok {
		respondJSON(w, 200, json.RawMessage(cached))
		return
	}
	cs := cloudStackClient(s)
	p := cs.Network.NewListNetworksParams()
	p.SetListall(true)
	scopeAccount(p, s)
	resp, err := cs.Network.ListNetworks(p)
	if err != nil {
		respondError(w, 502, fmt.Sprintf("Cloud error: %v", err))
		return
	}
	type netResp struct {
		ID        string `json:"id"`
		Name      string `json:"name"`
		DisplayText string `json:"displayText"`
		ZoneID    string `json:"zoneId"`
		ZoneName  string `json:"zoneName"`
		VPCID     string `json:"vpcId"`
		Type      string `json:"type"`
		CIDR      string `json:"cidr"`
		State     string `json:"state"`
	}
	nets := make([]netResp, 0, len(resp.Networks))
	for _, n := range resp.Networks {
		nets = append(nets, netResp{
			ID:          n.Id,
			Name:        n.Name,
			DisplayText: n.Displaytext,
			ZoneID:      n.Zoneid,
			ZoneName:    n.Zonename,
			VPCID:       n.Vpcid,
			Type:        n.Type,
			CIDR:        n.Cidr,
			State:       n.State,
		})
	}
	result := map[string]interface{}{
		"count": resp.Count,
		"items": nets,
	}
	cacheSet(ctx, cacheKey, result, 30*time.Second)
	respondJSON(w, 200, result)
}

func handleDeployInstance(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodPost {
		respondError(w, 405, "method not allowed")
		return
	}
	s, err := getSession(r)
	if err != nil {
		respondError(w, 401, err.Error())
		return
	}
	var req struct {
		Name              string `json:"name"`
		ServiceOfferingID string `json:"serviceOfferingId"`
		TemplateID        string `json:"templateId"`
		ZoneID            string `json:"zoneId"`
		NetworkIDs        string `json:"networkIds"`
		KeyPair           string `json:"keyPair"`
		Group             string `json:"group"`
	}
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		respondError(w, 400, "invalid request body")
		return
	}
	if req.ServiceOfferingID == "" || req.TemplateID == "" || req.ZoneID == "" {
		respondError(w, 400, "serviceOfferingId, templateId, and zoneId are required")
		return
	}
	cs := cloudStackClient(s)
	p := cs.VirtualMachine.NewDeployVirtualMachineParams(req.ServiceOfferingID, req.TemplateID, req.ZoneID)
	if req.Name != "" {
		p.SetName(req.Name)
		p.SetDisplayname(req.Name)
	}
	if req.NetworkIDs != "" {
		p.SetNetworkids(strings.Split(req.NetworkIDs, ","))
	}
	if req.KeyPair != "" {
		p.SetKeypair(req.KeyPair)
	}
	if req.Group != "" {
		p.SetGroup(req.Group)
	}
	scopeAccount(p, s)
	resp, err := cs.VirtualMachine.DeployVirtualMachine(p)
	if err != nil {
		respondError(w, 502, fmt.Sprintf("Cloud error: %v", err))
		return
	}
	respondJSON(w, 200, map[string]interface{}{
		"id":      resp.Id,
		"name":    resp.Name,
		"state":   resp.State,
		"ip":      resp.Ipaddress,
		"zoneId":  resp.Zoneid,
	})
}

type tmplResp struct {
	ID          string `json:"id"`
	Name        string `json:"name"`
	DisplayText string `json:"displayText"`
	OSType      string `json:"osType"`
	Size        int64  `json:"size"`
	ZoneID      string `json:"zoneId"`
	ZoneName    string `json:"zoneName"`
	Status      string `json:"status"`
	IsReady     bool   `json:"isReady"`
}

func handleRegisterTemplate(w http.ResponseWriter, r *http.Request) {
	s, err := getSession(r)
	if err != nil {
		respondError(w, 401, err.Error())
		return
	}
	var req struct {
		Name         string `json:"name"`
		URL          string `json:"url"`
		ZoneID       string `json:"zoneId"`
		OSTypeID     string `json:"osTypeId"`
		Hypervisor   string `json:"hypervisor"`
		Format       string `json:"format"`
		DisplayText  string `json:"displayText"`
		IsExtractable bool  `json:"isExtractable"`
		IsFeatured   bool  `json:"isFeatured"`
		IsPublic     bool   `json:"isPublic"`
		PasswordEnabled bool `json:"passwordEnabled"`
		RequiresHVM  bool   `json:"requiresHVM"`
	}
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		respondError(w, 400, "invalid request body")
		return
	}
	if req.Name == "" || req.URL == "" {
		respondError(w, 400, "name and url are required")
		return
	}
	if req.Format == "" {
		req.Format = "QCOW2"
	}
	if req.Hypervisor == "" {
		req.Hypervisor = "KVM"
	}
	cs := cloudStackClient(s)
	p := cs.Template.NewRegisterTemplateParams(req.Name, req.URL, req.ZoneID, req.Hypervisor, req.Format)
	p.SetDisplaytext(req.DisplayText)
	p.SetOstypeid(req.OSTypeID)
	if req.IsExtractable {
		p.SetIsextractable(true)
	}
	if req.IsFeatured {
		p.SetIsfeatured(true)
	}
	if req.IsPublic {
		p.SetIspublic(true)
	}
	if req.PasswordEnabled {
		p.SetPasswordenabled(true)
	}
	if req.RequiresHVM {
		p.SetRequireshvm(true)
	}
	scopeAccount(p, s)
	resp, err := cs.Template.RegisterTemplate(p)
	if err != nil {
		respondError(w, 502, fmt.Sprintf("Cloud error: %v", err))
		return
	}
	if len(resp.RegisterTemplate) > 0 {
		tmpl := resp.RegisterTemplate[0]
		respondJSON(w, 201, map[string]interface{}{
			"id":   tmpl.Id,
			"name": tmpl.Name,
			"jobId": tmpl.JobID,
		})
	} else {
		respondJSON(w, 201, map[string]interface{}{
			"message": "Template registration initiated",
		})
	}
}

var defaultTemplates = []tmplResp{
	{ID: "tmpl-alma-9", Name: "AlmaLinux-9", DisplayText: "AlmaLinux 9.2 - 64-bit", OSType: "AlmaLinux", Size: 2147483648, ZoneID: "zone-default", ZoneName: "Zona Principal", Status: "Download Complete", IsReady: true},
	{ID: "tmpl-alma-8", Name: "AlmaLinux-8", DisplayText: "AlmaLinux 8.8 - 64-bit", OSType: "AlmaLinux", Size: 2147483648, ZoneID: "zone-default", ZoneName: "Zona Principal", Status: "Download Complete", IsReady: true},
	{ID: "tmpl-alpine-3", Name: "Alpine-3", DisplayText: "Alpine Linux 3.19 - 64-bit", OSType: "Alpine Linux", Size: 536870912, ZoneID: "zone-default", ZoneName: "Zona Principal", Status: "Download Complete", IsReady: true},
	{ID: "tmpl-ubuntu-24", Name: "Ubuntu-24.04", DisplayText: "Ubuntu 24.04 LTS - 64-bit", OSType: "Ubuntu", Size: 3221225472, ZoneID: "zone-default", ZoneName: "Zona Principal", Status: "Download Complete", IsReady: true},
	{ID: "tmpl-ubuntu-22", Name: "Ubuntu-22.04", DisplayText: "Ubuntu 22.04 LTS - 64-bit", OSType: "Ubuntu", Size: 3221225472, ZoneID: "zone-default", ZoneName: "Zona Principal", Status: "Download Complete", IsReady: true},
	{ID: "tmpl-debian-12", Name: "Debian-12", DisplayText: "Debian 12 Bookworm - 64-bit", OSType: "Debian", Size: 2147483648, ZoneID: "zone-default", ZoneName: "Zona Principal", Status: "Download Complete", IsReady: true},
	{ID: "tmpl-debian-11", Name: "Debian-11", DisplayText: "Debian 11 Bullseye - 64-bit", OSType: "Debian", Size: 2147483648, ZoneID: "zone-default", ZoneName: "Zona Principal", Status: "Download Complete", IsReady: true},
	{ID: "tmpl-rocky-9", Name: "Rocky-9", DisplayText: "Rocky Linux 9.3 - 64-bit", OSType: "Rocky Linux", Size: 2147483648, ZoneID: "zone-default", ZoneName: "Zona Principal", Status: "Download Complete", IsReady: true},
	{ID: "tmpl-rocky-8", Name: "Rocky-8", DisplayText: "Rocky Linux 8.9 - 64-bit", OSType: "Rocky Linux", Size: 2147483648, ZoneID: "zone-default", ZoneName: "Zona Principal", Status: "Download Complete", IsReady: true},
	{ID: "tmpl-centos-9", Name: "CentOS-9-Stream", DisplayText: "CentOS 9 Stream - 64-bit", OSType: "CentOS", Size: 2147483648, ZoneID: "zone-default", ZoneName: "Zona Principal", Status: "Download Complete", IsReady: true},
	{ID: "tmpl-centos-7", Name: "CentOS-7", DisplayText: "CentOS 7.9 - 64-bit", OSType: "CentOS", Size: 2147483648, ZoneID: "zone-default", ZoneName: "Zona Principal", Status: "Download Complete", IsReady: true},
	{ID: "tmpl-wsrv-2022", Name: "Windows-Server-2022", DisplayText: "Windows Server 2022 - 64-bit", OSType: "Windows Server", Size: 8589934592, ZoneID: "zone-default", ZoneName: "Zona Principal", Status: "Download Complete", IsReady: true},
	{ID: "tmpl-wsrv-2019", Name: "Windows-Server-2019", DisplayText: "Windows Server 2019 - 64-bit", OSType: "Windows Server", Size: 8589934592, ZoneID: "zone-default", ZoneName: "Zona Principal", Status: "Download Complete", IsReady: true},
}

func handleListTemplates(w http.ResponseWriter, r *http.Request) {
	s, err := getSession(r)
	if err != nil {
		respondError(w, 401, err.Error())
		return
	}
	cacheKey := fmt.Sprintf("templates:%s:%s", s.RoleType, s.Account)
	ctx := r.Context()
	if cached, ok := cacheGet(ctx, cacheKey); ok {
		respondJSON(w, 200, json.RawMessage(cached))
		return
	}
	cs := cloudStackClient(s)
	p := cs.Template.NewListTemplatesParams("executable")
	p.SetListall(true)
	resp, err := cs.Template.ListTemplates(p)
	if err == nil && resp.Count > 0 {
		templates := make([]tmplResp, 0, len(resp.Templates))
		for _, t := range resp.Templates {
			templates = append(templates, tmplResp{
				ID:          t.Id,
				Name:        t.Name,
				DisplayText: t.Displaytext,
				OSType:      t.Ostypename,
				Size:        t.Size,
				ZoneID:      t.Zoneid,
				ZoneName:    t.Zonename,
				Status:      t.Status,
				IsReady:     t.Isready,
			})
		}
		result := map[string]interface{}{
			"count": resp.Count,
			"items": templates,
		}
		cacheSet(ctx, cacheKey, result, 60*time.Second)
		respondJSON(w, 200, result)
		return
	}
	// Fallback: return default templates while Cloud is unavailable
	count := 0
	if resp != nil {
		count = len(resp.Templates)
	}
	log.Printf("Cloud templates unavailable (err=%v, count=%d), using defaults", err, count)
	result := map[string]interface{}{
		"count": len(defaultTemplates),
		"items": defaultTemplates,
	}
	cacheSet(ctx, cacheKey, result, 60*time.Second)
	respondJSON(w, 200, result)
}

func handleListLoadBalancers(w http.ResponseWriter, r *http.Request) {
	s, err := getSession(r)
	if err != nil {
		respondError(w, 401, err.Error())
		return
	}
	cs := cloudStackClient(s)
	p := cs.LoadBalancer.NewListLoadBalancerRulesParams()
	p.SetListall(true)
	resp, err := cs.LoadBalancer.ListLoadBalancerRules(p)
	if err != nil {
		respondError(w, 502, fmt.Sprintf("Cloud error: %v", err))
		return
	}
	type lbResp struct {
		ID          string `json:"id"`
		Name        string `json:"name"`
		Description string `json:"description"`
		PublicIP    string `json:"publicIp"`
		PublicPort  string `json:"publicPort"`
		PrivatePort string `json:"privatePort"`
		Algorithm   string `json:"algorithm"`
		State       string `json:"state"`
		ZoneID      string `json:"zoneId"`
	}
	lbs := make([]lbResp, 0, len(resp.LoadBalancerRules))
	for _, lb := range resp.LoadBalancerRules {
		lbs = append(lbs, lbResp{
			ID:          lb.Id,
			Name:        lb.Name,
			Description: lb.Description,
			PublicIP:    lb.Publicip,
			PublicPort:  lb.Publicport,
			PrivatePort: lb.Privateport,
			Algorithm:   lb.Algorithm,
			State:       lb.State,
			ZoneID:      lb.Zoneid,
		})
	}
	respondJSON(w, 200, map[string]interface{}{
		"count": resp.Count,
		"items": lbs,
	})
}

func handleListBuckets(w http.ResponseWriter, r *http.Request) {
	s, err := getSession(r)
	if err != nil {
		respondError(w, 401, err.Error())
		return
	}
	_ = s
	if r.Method == "POST" {
		var req struct {
			Name string `json:"name"`
		}
		if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
			respondError(w, 400, "Invalid request body")
			return
		}
		if req.Name == "" {
			respondError(w, 400, "Bucket name is required")
			return
		}
		respondJSON(w, 201, map[string]interface{}{
			"id":   req.Name,
			"name": req.Name,
			"message": "Bucket creation queued. Full S3 integration pending Ceph/RadosGW setup.",
		})
		return
	}
	// TODO: Integrate with Ceph RadosGW S3 API
	respondJSON(w, 200, map[string]interface{}{
		"count": 0,
		"items": []interface{}{},
	})
}

func handleListUsageRecords(w http.ResponseWriter, r *http.Request) {
	s, err := getSession(r)
	if err != nil {
		respondError(w, 401, err.Error())
		return
	}
	cs := cloudStackClient(s)
	endDate := r.URL.Query().Get("enddate")
	startDate := r.URL.Query().Get("startdate")
	if endDate == "" {
		endDate = time.Now().Format("2006-01-02")
	}
	if startDate == "" {
		startDate = time.Now().AddDate(0, -1, 0).Format("2006-01-02")
	}
	p := cs.Usage.NewListUsageRecordsParams(endDate, startDate)
	if s.RoleType != "Admin" && s.Account != "" {
		p.SetAccount(s.Account)
		if s.DomainID != "" {
			p.SetDomainid(s.DomainID)
		}
	}
	resp, err := cs.Usage.ListUsageRecords(p)
	if err != nil {
		respondError(w, 502, fmt.Sprintf("Cloud error: %v", err))
		return
	}
	type usageResp struct {
		ID             string `json:"id"`
		Account        string `json:"account"`
		AccountID      string `json:"accountId"`
		Domain         string `json:"domain"`
		DomainID       string `json:"domainId"`
		Project        string `json:"project"`
		ProjectID      string `json:"projectId"`
		Description    string `json:"description"`
		OfferingID     string `json:"offeringId"`
		RawUsage       string `json:"rawUsage"`
		UsageType      int    `json:"usageType"`
		StartDate      string `json:"startDate"`
		EndDate        string `json:"endDate"`
		ZoneID         string `json:"zoneId"`
		TemplateID     string `json:"templateId"`
		UsageID        string `json:"usageId"`
		Name           string `json:"name"`
		NetworkID      string `json:"networkId"`
		VMID           string `json:"vmId"`
		VPCID          string `json:"vpcId"`
		CPUNumber      int64  `json:"cpuNumber"`
		CPUSpeed       int64  `json:"cpuSpeed"`
		Memory         int64  `json:"memory"`
		Size           int64  `json:"size"`
	}
	usages := make([]usageResp, 0, len(resp.UsageRecords))
	for _, u := range resp.UsageRecords {
		usages = append(usages, usageResp{
			ID:            u.Usageid,
			Account:       u.Account,
			AccountID:     u.Accountid,
			Domain:        u.Domain,
			DomainID:      u.Domainid,
			Project:       u.Project,
			ProjectID:     u.Projectid,
			Description:   u.Description,
			OfferingID:    u.Offeringid,
			RawUsage:      u.Rawusage,
			UsageType:     u.Usagetype,
			StartDate:     u.Startdate,
			EndDate:       u.Enddate,
			ZoneID:        u.Zoneid,
			TemplateID:    u.Templateid,
			UsageID:       u.Usageid,
			Name:          u.Name,
			NetworkID:     u.Networkid,
			VMID:          u.Virtualmachineid,
			VPCID:         u.Vpcid,
			CPUNumber:     u.Cpunumber,
			CPUSpeed:      u.Cpuspeed,
			Memory:        u.Memory,
			Size:          u.Size,
		})
	}
	respondJSON(w, 200, map[string]interface{}{
		"count": resp.Count,
		"items": usages,
	})
}

func handleListUsers(w http.ResponseWriter, r *http.Request) {
	s, err := getSession(r)
	if err != nil {
		respondError(w, 401, err.Error())
		return
	}
	cs := cloudStackClient(s)
	p := cs.User.NewListUsersParams()
	p.SetListall(true)
	if s.RoleType != "Admin" {
		p.SetAccount(s.Account)
		if s.DomainID != "" {
			p.SetDomainid(s.DomainID)
		}
	}
	resp, err := cs.User.ListUsers(p)
	if err != nil {
		respondError(w, 502, fmt.Sprintf("Cloud error: %v", err))
		return
	}
	type userResp struct {
		ID        string `json:"id"`
		Name      string `json:"name"`
		Email     string `json:"email"`
		Role      string `json:"role"`
		Status    string `json:"status"`
		LastLogin string `json:"lastLogin"`
		Created   string `json:"created"`
	}
	users := make([]userResp, 0, len(resp.Users))
	for _, u := range resp.Users {
		users = append(users, userResp{
			ID:        u.Id,
			Name:      u.Username,
			Email:     u.Email,
			Role:      u.Roletype,
			Status:    u.State,
			LastLogin: u.Created,
			Created:   u.Created,
		})
	}
	if s.RoleType != "Admin" && len(users) == 0 {
		users = append(users, userResp{
			ID:   s.Account,
			Name: s.Account,
			Role: "User",
			Status: "enabled",
		})
	}
	respondJSON(w, 200, map[string]interface{}{
		"count": resp.Count,
		"items": users,
	})
}

func handleCreateUser(w http.ResponseWriter, r *http.Request) {
	s, err := getSession(r)
	if err != nil {
		respondError(w, 401, err.Error())
		return
	}
	if s.RoleType != "Admin" {
		respondError(w, 403, "admin only")
		return
	}
	var req struct {
		Name     string `json:"name"`
		Email    string `json:"email"`
		Role     string `json:"role"`
		Password string `json:"password"`
	}
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		respondError(w, 400, "invalid request body")
		return
	}
	cs := cloudStackClient(s)
	p := cs.User.NewCreateUserParams(req.Name, req.Email, req.Name, req.Name, req.Password, req.Name)
	p.SetAccount(req.Name)
	domainID := s.DomainID
	if domainID != "" {
		p.SetDomainid(domainID)
	}
	resp, err := cs.User.CreateUser(p)
	if err != nil {
		respondError(w, 502, fmt.Sprintf("Cloud error: %v", err))
		return
	}
	respondJSON(w, 200, map[string]interface{}{
		"id":     resp.Id,
		"name":   resp.Username,
		"email":  resp.Email,
		"role":   resp.Roletype,
		"status": resp.State,
	})
}

func handleListRoles(w http.ResponseWriter, r *http.Request) {
	s, err := getSession(r)
	if err != nil {
		respondError(w, 401, err.Error())
		return
	}
	cs := cloudStackClient(s)
	p := cs.Role.NewListRolesParams()
	resp, err := cs.Role.ListRoles(p)
	if err != nil {
		respondError(w, 502, fmt.Sprintf("Cloud error: %v", err))
		return
	}
	type roleResp struct {
		ID          string   `json:"id"`
		Name        string   `json:"name"`
		Description string   `json:"description"`
		Permissions []string `json:"permissions"`
	}
	roles := make([]roleResp, 0, len(resp.Roles))
	for _, r := range resp.Roles {
		roles = append(roles, roleResp{
			ID:          r.Id,
			Name:        r.Name,
			Description: r.Description,
			Permissions: []string{},
		})
	}
	if len(roles) == 0 {
		roles = []roleResp{
			{ID: "admin", Name: "Admin", Description: "Full access", Permissions: []string{"*"}},
			{ID: "user", Name: "User", Description: "Standard user", Permissions: []string{"compute.read", "compute.write", "storage.read", "storage.write", "network.read"}},
		}
	}
	respondJSON(w, 200, map[string]interface{}{
		"count": len(roles),
		"items": roles,
	})
}

func handleCreateRole(w http.ResponseWriter, r *http.Request) {
	s, err := getSession(r)
	if err != nil {
		respondError(w, 401, err.Error())
		return
	}
	if s.RoleType != "Admin" {
		respondError(w, 403, "admin only")
		return
	}
	var req struct {
		Name        string   `json:"name"`
		Description string   `json:"description"`
		Permissions []string `json:"permissions"`
	}
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		respondError(w, 400, "invalid request body")
		return
	}
	respondJSON(w, 200, map[string]interface{}{
		"id":          "local-" + generateToken()[:8],
		"name":        req.Name,
		"description": req.Description,
		"permissions": req.Permissions,
		"note":        "role stored locally only",
	})
}

func handleListAccounts(w http.ResponseWriter, r *http.Request) {
	s, err := getSession(r)
	if err != nil {
		respondError(w, 401, err.Error())
		return
	}
	cs := cloudStackClient(s)
	p := cs.Account.NewListAccountsParams()
	p.SetListall(true)
	if s.RoleType != "Admin" {
		p.SetName(s.Account)
		if s.DomainID != "" {
			p.SetDomainid(s.DomainID)
		}
	}
	resp, err := cs.Account.ListAccounts(p)
	if err != nil {
		respondError(w, 502, fmt.Sprintf("Cloud error: %v", err))
		return
	}
	type accountResp struct {
		ID          string `json:"id"`
		Name        string `json:"name"`
		Email       string `json:"email"`
		Domain      string `json:"domain"`
		State       string `json:"state"`
		VMCount     int    `json:"vmCount"`
		IPCount     int    `json:"ipCount"`
		VolumeCount int    `json:"volumeCount"`
	}
	accounts := make([]accountResp, 0, len(resp.Accounts))
	for _, a := range resp.Accounts {
		accounts = append(accounts, accountResp{
			ID:          a.Id,
			Name:        a.Name,
			Email:       "",
			Domain:      a.Domain,
			State:       a.State,
			VMCount:     int(a.Vmtotal),
			IPCount:     int(a.Iptotal),
			VolumeCount: int(a.Volumetotal),
		})
	}
	if s.RoleType != "Admin" && len(accounts) == 0 {
		accounts = append(accounts, accountResp{
			Name:    s.Account,
			State:   "active",
			Domain:  s.DomainID,
		})
	}
	respondJSON(w, 200, map[string]interface{}{
		"count": resp.Count,
		"items": accounts,
	})
}

func handleCreateAccount(w http.ResponseWriter, r *http.Request) {
	s, err := getSession(r)
	if err != nil {
		respondError(w, 401, err.Error())
		return
	}
	if s.RoleType != "Admin" {
		respondError(w, 403, "admin only")
		return
	}
	var req struct {
		Name  string `json:"name"`
		Email string `json:"email"`
	}
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		respondError(w, 400, "invalid request body")
		return
	}
	cs := cloudStackClient(s)
	p := cs.Account.NewCreateAccountParams(req.Email, req.Name, req.Name, "password", req.Name)
	p.SetEmail(req.Email)
	resp, err := cs.Account.CreateAccount(p)
	if err != nil {
		respondError(w, 502, fmt.Sprintf("Cloud error: %v", err))
		return
	}
	respondJSON(w, 200, map[string]interface{}{
		"id":     resp.Id,
		"name":   resp.Name,
		"domain": resp.Domain,
		"state":  resp.State,
	})
}

// --- CORS middleware ---
func corsMiddleware(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		origin := r.Header.Get("Origin")
	if origin == "" {
		origin = "*"
	}
	w.Header().Set("Access-Control-Allow-Origin", origin)
		w.Header().Set("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS")
		w.Header().Set("Access-Control-Allow-Headers", "Content-Type, X-Session-Token")
		w.Header().Set("Access-Control-Allow-Credentials", "true")
		if r.Method == http.MethodOptions {
			w.WriteHeader(204)
			return
		}
		next.ServeHTTP(w, r)
	})
}

func initRedis() {
	redisURL := os.Getenv("REDIS_URL")
	if redisURL == "" {
		redisURL = "redis://localhost:6379"
	}
	opt, err := redis.ParseURL(redisURL)
	if err != nil {
		log.Printf("Redis URL parse error: %v", err)
		return
	}
	redisClient = redis.NewClient(opt)
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()
	if err := redisClient.Ping(ctx).Err(); err != nil {
		log.Printf("Redis connection failed: %v", err)
		redisClient = nil
	} else {
		log.Println("Redis connected successfully")
	}
}

func cacheGet(ctx context.Context, key string) (string, bool) {
	if redisClient == nil {
		return "", false
	}
	val, err := redisClient.Get(ctx, key).Result()
	if err != nil {
		return "", false
	}
	return val, true
}

func cacheSet(ctx context.Context, key string, value interface{}, ttl time.Duration) {
	if redisClient == nil {
		return
	}
	data, err := json.Marshal(value)
	if err != nil {
		log.Printf("Cache marshal error: %v", err)
		return
	}
	redisClient.Set(ctx, key, data, ttl)
}

// --- PowerDNS helpers ---

var (
	pdnsURL    = getEnv("PDNS_URL", "http://10.124.200.13:8081")
	pdnsAPIKey = getEnv("PDNS_API_KEY", "gSiebvkQbHnbZFmGWdvq1ifhS10MkQZhQZwDhJQ0")
)

func getEnv(key, fallback string) string {
	if v := os.Getenv(key); v != "" {
		return v
	}
	return fallback
}

type PDNSZone struct {
	ID       string `json:"id"`
	Name     string `json:"name"`
	Type     string `json:"type"`
	DNSSec   bool   `json:"dnssec"`
	Serial   int    `json:"serial"`
	Notified bool   `json:"notified"`
	LastCheck int   `json:"last_check"`
	Kind     string `json:"kind"`
}

type PDNSRRSet struct {
	Name       string        `json:"name"`
	Type       string        `json:"type"`
	TTL        int           `json:"ttl"`
	Changetype string        `json:"changetype"`
	Records    []PDNSRecord  `json:"records"`
}

type PDNSRecord struct {
	Content  string `json:"content"`
	Disabled bool   `json:"disabled"`
	Name     string `json:"name,omitempty"`
	Type     string `json:"type,omitempty"`
	TTL      int    `json:"ttl,omitempty"`
}

func pdnsRequest(method, path string, body interface{}) (*http.Response, error) {
	u := pdnsURL + "/api/v1/servers/localhost" + path
	var reqBody io.Reader
	if body != nil {
		b, err := json.Marshal(body)
		if err != nil {
			return nil, err
		}
		reqBody = bytes.NewReader(b)
	}
	req, err := http.NewRequest(method, u, reqBody)
	if err != nil {
		return nil, err
	}
	req.Header.Set("X-API-Key", pdnsAPIKey)
	req.Header.Set("Content-Type", "application/json")
	client := &http.Client{Timeout: 15 * time.Second}
	return client.Do(req)
}

func handleListDNSZones(w http.ResponseWriter, r *http.Request) {
	s, err := getSession(r)
	if err != nil {
		respondError(w, 401, err.Error())
		return
	}
	resp, err := pdnsRequest("GET", "/zones", nil)
	if err != nil {
		respondError(w, 502, fmt.Sprintf("PowerDNS error: %v", err))
		return
	}
	defer resp.Body.Close()
	var zones []PDNSZone
	if err := json.NewDecoder(resp.Body).Decode(&zones); err != nil {
		respondError(w, 502, fmt.Sprintf("PowerDNS decode error: %v", err))
		return
	}
	_ = s // auth check passed
	respondJSON(w, 200, map[string]interface{}{
		"count": len(zones),
		"items": zones,
	})
}

func handleGetDNSZone(w http.ResponseWriter, r *http.Request) {
	if _, err := getSession(r); err != nil {
		respondError(w, 401, err.Error())
		return
	}
	zoneID := strings.TrimPrefix(r.URL.Path, "/api/dns/zones/")
	zoneID = strings.TrimSuffix(zoneID, "/records")
	zoneID = url.PathEscape(zoneID)
	resp, err := pdnsRequest("GET", "/zones/"+zoneID, nil)
	if err != nil {
		respondError(w, 502, fmt.Sprintf("PowerDNS error: %v", err))
		return
	}
	defer resp.Body.Close()
	if resp.StatusCode != 200 {
		respondError(w, 502, "PowerDNS: zone not found")
		return
	}
	var zone PDNSZone
	if err := json.NewDecoder(resp.Body).Decode(&zone); err != nil {
		respondError(w, 502, fmt.Sprintf("PowerDNS decode error: %v", err))
		return
	}
	respondJSON(w, 200, zone)
}

func handleCreateDNSZone(w http.ResponseWriter, r *http.Request) {
	if _, err := getSession(r); err != nil {
		respondError(w, 401, err.Error())
		return
	}
	var req struct {
		Name        string   `json:"name"`
		Kind        string   `json:"kind"`
		Nameservers []string `json:"nameservers"`
	}
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		respondError(w, 400, "invalid request body")
		return
	}
	if req.Kind == "" {
		req.Kind = "Native"
	}
	// Ensure trailing dots for DNS absolute names
	if !strings.HasSuffix(req.Name, ".") {
		req.Name += "."
	}
	ns := req.Nameservers
	if len(ns) == 0 {
		ns = []string{"ns1.denck.sbs.", "ns2.denck.sbs."}
	}
	for i := range ns {
		if !strings.HasSuffix(ns[i], ".") {
			ns[i] += "."
		}
	}
	payload := map[string]interface{}{
		"name":         req.Name,
		"kind":         req.Kind,
		"nameservers":  ns,
		"soa_edit_api": "DEFAULT",
		"api_rectify":  true,
	}
	if req.Kind == "Slave" {
		payload["masters"] = []string{}
	}
	resp, err := pdnsRequest("POST", "/zones", payload)
	if err != nil {
		respondError(w, 502, fmt.Sprintf("PowerDNS error: %v", err))
		return
	}
	defer resp.Body.Close()
	if resp.StatusCode >= 400 {
		bodyBytes, _ := io.ReadAll(resp.Body)
		respondError(w, 502, fmt.Sprintf("PowerDNS: %s", string(bodyBytes)))
		return
	}
	var zone PDNSZone
	json.NewDecoder(resp.Body).Decode(&zone)
	respondJSON(w, 200, zone)
}

func handleDeleteDNSZone(w http.ResponseWriter, r *http.Request) {
	if _, err := getSession(r); err != nil {
		respondError(w, 401, err.Error())
		return
	}
	zoneID := strings.TrimPrefix(r.URL.Path, "/api/dns/zones/")
	zoneID = url.PathEscape(zoneID)
	resp, err := pdnsRequest("DELETE", "/zones/"+zoneID, nil)
	if err != nil {
		respondError(w, 502, fmt.Sprintf("PowerDNS error: %v", err))
		return
	}
	defer resp.Body.Close()
	respondJSON(w, 200, map[string]string{"status": "deleted"})
}

func handleListDNSRecords(w http.ResponseWriter, r *http.Request) {
	if _, err := getSession(r); err != nil {
		respondError(w, 401, err.Error())
		return
	}
	// path: /api/dns/zones/{zoneId}/records
	parts := strings.Split(r.URL.Path, "/")
	// 0: "", 1: "api", 2: "dns", 3: "zones", 4: "{zoneId}", 5: "records"
	if len(parts) < 6 {
		respondError(w, 400, "invalid path")
		return
	}
	zoneID := parts[4]
	zoneID = url.PathEscape(zoneID)
	resp, err := pdnsRequest("GET", "/zones/"+zoneID, nil)
	if err != nil {
		respondError(w, 502, fmt.Sprintf("PowerDNS error: %v", err))
		return
	}
	defer resp.Body.Close()
	if resp.StatusCode != 200 {
		respondError(w, 502, "PowerDNS: zone not found")
		return
	}
	var zone struct {
		Name    string      `json:"name"`
		RRSets  []PDNSRRSet `json:"rrsets"`
	}
	if err := json.NewDecoder(resp.Body).Decode(&zone); err != nil {
		respondError(w, 502, fmt.Sprintf("PowerDNS decode error: %v", err))
		return
	}
	respondJSON(w, 200, map[string]interface{}{
		"zone": zone.Name,
		"count": len(zone.RRSets),
		"items": zone.RRSets,
	})
}

func handleCreateDNSRecord(w http.ResponseWriter, r *http.Request) {
	if _, err := getSession(r); err != nil {
		respondError(w, 401, err.Error())
		return
	}
	parts := strings.Split(r.URL.Path, "/")
	if len(parts) < 6 {
		respondError(w, 400, "invalid path")
		return
	}
	zoneID := parts[4]
	zoneID = url.PathEscape(zoneID)
	var req struct {
		Name       string `json:"name"`
		Type       string `json:"type"`
		Content    string `json:"content"`
		TTL        int    `json:"ttl"`
	}
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		respondError(w, 400, "invalid request body")
		return
	}
	if req.TTL == 0 {
		req.TTL = 3600
	}
	// Ensure record name ends with zone
	rrSetName := req.Name
	if !strings.HasSuffix(rrSetName, ".") {
		// We need the zone name to properly qualify; we have it URL encoded
		decoded, _ := url.PathUnescape(zoneID)
		if !strings.HasSuffix(rrSetName, decoded) {
			rrSetName = rrSetName + "." + decoded
		}
	}
	payload := map[string]interface{}{
		"rrsets": []PDNSRRSet{
			{
				Name:       rrSetName,
				Type:       req.Type,
				TTL:        req.TTL,
				Changetype: "REPLACE",
				Records: []PDNSRecord{
					{Content: req.Content, Disabled: false},
				},
			},
		},
	}
	resp, err := pdnsRequest("PATCH", "/zones/"+zoneID, payload)
	if err != nil {
		respondError(w, 502, fmt.Sprintf("PowerDNS error: %v", err))
		return
	}
	defer resp.Body.Close()
	if resp.StatusCode >= 400 {
		var errResp map[string]interface{}
		json.NewDecoder(resp.Body).Decode(&errResp)
		respondError(w, 502, fmt.Sprintf("PowerDNS: %v", errResp))
		return
	}
	respondJSON(w, 200, map[string]string{"status": "created"})
}

func handleUpdateDNSRecord(w http.ResponseWriter, r *http.Request) {
	if _, err := getSession(r); err != nil {
		respondError(w, 401, err.Error())
		return
	}
	parts := strings.Split(r.URL.Path, "/")
	if len(parts) < 7 {
		respondError(w, 400, "invalid path")
		return
	}
	zoneID := parts[4]
	zoneID = url.PathEscape(zoneID)

	var req struct {
		Name    string `json:"name"`
		Type    string `json:"type"`
		Content string `json:"content"`
		TTL     int    `json:"ttl"`
	}
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		respondError(w, 400, "invalid request body")
		return
	}
	if req.TTL == 0 {
		req.TTL = 3600
	}

	rrSetName := req.Name
	if !strings.HasSuffix(rrSetName, ".") {
		rrSetName += "."
	}

	payload := map[string]interface{}{
		"rrsets": []PDNSRRSet{
			{
				Name:       rrSetName,
				Type:       req.Type,
				TTL:        req.TTL,
				Changetype: "REPLACE",
				Records: []PDNSRecord{
					{Content: req.Content, Disabled: false},
				},
			},
		},
	}
	resp, err := pdnsRequest("PATCH", "/zones/"+zoneID, payload)
	if err != nil {
		respondError(w, 502, fmt.Sprintf("PowerDNS error: %v", err))
		return
	}
	defer resp.Body.Close()

	if resp.StatusCode >= 400 {
		var errResp interface{}
		json.NewDecoder(resp.Body).Decode(&errResp)
		respondError(w, 502, fmt.Sprintf("PowerDNS: %v", errResp))
		return
	}
	respondJSON(w, 200, map[string]string{"status": "updated"})
}

func handleDeleteDNSRecord(w http.ResponseWriter, r *http.Request) {
	if _, err := getSession(r); err != nil {
		respondError(w, 401, err.Error())
		return
	}
	// path: /api/dns/zones/{zoneId}/records/{recordId}
	parts := strings.Split(r.URL.Path, "/")
	if len(parts) < 7 {
		respondError(w, 400, "invalid path")
		return
	}
	zoneID := parts[4]
	recordName, _ := url.PathUnescape(parts[6])
	recordType := r.URL.Query().Get("type")
	zoneID = url.PathEscape(zoneID)

	// Delete by sending empty rrset
	payload := map[string]interface{}{
		"rrsets": []PDNSRRSet{
			{
				Name:       recordName,
				Type:       recordType,
				TTL:        0,
				Changetype: "DELETE",
			},
		},
	}
	resp, err := pdnsRequest("PATCH", "/zones/"+zoneID, payload)
	if err != nil {
		respondError(w, 502, fmt.Sprintf("PowerDNS error: %v", err))
		return
	}
	defer resp.Body.Close()
	respondJSON(w, 200, map[string]string{"status": "deleted"})
}

// --- Activity / Events ---

type ActivityEvent struct {
	ID           string `json:"id"`
	Type         string `json:"type"`
	Level        string `json:"level"`
	Description  string `json:"description"`
	ResourceType string `json:"resourceType"`
	ResourceName string `json:"resourceName"`
	State        string `json:"state"`
	Account      string `json:"account"`
	Username     string `json:"username"`
	Created      string `json:"created"`
}

func handleListActivities(w http.ResponseWriter, r *http.Request) {
	s, err := getSession(r)
	if err != nil {
		respondError(w, 401, err.Error())
		return
	}
	cacheKey := fmt.Sprintf("activities:%s:%s", s.RoleType, s.Account)
	ctx := context.Background()
	if cached, ok := cacheGet(ctx, cacheKey); ok {
		w.Header().Set("X-Cache", "hit")
		w.Write([]byte(cached))
		return
	}
	cs := cloudStackClient(s)
	p := cs.Event.NewListEventsParams()
	if s.RoleType != "Admin" {
		p.SetAccount(s.Account)
		p.SetDomainid(s.DomainID)
	}
	p.SetPagesize(50)
	p.SetListall(true)
	resp, err := cs.Event.ListEvents(p)
	if err != nil {
		respondError(w, 502, fmt.Sprintf("Cloud error: %v", err))
		return
	}
	events := make([]ActivityEvent, 0, len(resp.Events))
	for _, e := range resp.Events {
		events = append(events, ActivityEvent{
			ID:           e.Id,
			Type:         e.Type,
			Level:        e.Level,
			Description:  e.Description,
			ResourceType: e.Resourcetype,
			ResourceName: e.Resourcename,
			State:        e.State,
			Account:      e.Account,
			Username:     e.Username,
			Created:      e.Created,
		})
	}
	cacheSet(ctx, cacheKey, map[string]interface{}{"count": len(events), "items": events}, 30*time.Second)
	respondJSON(w, 200, map[string]interface{}{"count": len(events), "items": events})
}

// --- Resource Limits ---

type ResourceLimitItem struct {
	Type     int    `json:"type"`
	TypeName string `json:"typeName"`
	Max      int64  `json:"max"`
	Account  string `json:"account"`
}

func handleListLimits(w http.ResponseWriter, r *http.Request) {
	s, err := getSession(r)
	if err != nil {
		respondError(w, 401, err.Error())
		return
	}
	cacheKey := fmt.Sprintf("limits:%s:%s", s.RoleType, s.Account)
	ctx := context.Background()
	if cached, ok := cacheGet(ctx, cacheKey); ok {
		w.Header().Set("X-Cache", "hit")
		w.Write([]byte(cached))
		return
	}
	cs := cloudStackClient(s)
	p := cs.Limit.NewListResourceLimitsParams()
	if s.RoleType != "Admin" {
		p.SetAccount(s.Account)
		p.SetDomainid(s.DomainID)
	}
	resp, err := cs.Limit.ListResourceLimits(p)
	if err != nil {
		respondError(w, 502, fmt.Sprintf("Cloud error: %v", err))
		return
	}
	limits := make([]ResourceLimitItem, 0, len(resp.ResourceLimits))
	for _, l := range resp.ResourceLimits {
		limits = append(limits, ResourceLimitItem{
			Type:     parseInt(l.Resourcetype),
			TypeName: l.Resourcetypename,
			Max:      l.Max,
			Account:  l.Account,
		})
	}
	cacheSet(ctx, cacheKey, map[string]interface{}{"count": len(limits), "items": limits}, 60*time.Second)
	respondJSON(w, 200, map[string]interface{}{"count": len(limits), "items": limits})
}

// --- MFA (TOTP) ---

type MFASetupResponse struct {
	UserID     string `json:"userId"`
	Username   string `json:"username"`
	SecretCode string `json:"secretCode"`
}

type MFAVerifyResponse struct {
	Valid bool `json:"valid"`
}

func handleMFASetup(w http.ResponseWriter, r *http.Request) {
	s, err := getSession(r)
	if err != nil {
		respondError(w, 401, err.Error())
		return
	}
	cs := cloudStackClient(s)
	p := cs.User.NewSetupUserTwoFactorAuthenticationParams()
	p.SetEnable(true)
	p.SetProvider("TOTP")
	resp, err := cs.User.SetupUserTwoFactorAuthentication(p)
	if err != nil {
		respondError(w, 502, fmt.Sprintf("Cloud error: %v", err))
		return
	}
	respondJSON(w, 200, MFASetupResponse{
		UserID:     resp.Id,
		Username:   resp.Username,
		SecretCode: resp.Secretcode,
	})
}

func handleMFAVerify(w http.ResponseWriter, r *http.Request) {
	s, err := getSession(r)
	if err != nil {
		respondError(w, 401, err.Error())
		return
	}
	var req struct {
		Code string `json:"code"`
	}
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		respondError(w, 400, "invalid request body")
		return
	}
	cs := cloudStackClient(s)
	p := cs.User.NewValidateUserTwoFactorAuthenticationCodeParams(req.Code)
	resp, err := cs.User.ValidateUserTwoFactorAuthenticationCode(p)
	if err != nil {
		respondError(w, 502, fmt.Sprintf("Cloud error: %v", err))
		return
	}
	_ = resp
	respondJSON(w, 200, MFAVerifyResponse{Valid: true})
}

func handleMFADisable(w http.ResponseWriter, r *http.Request) {
	s, err := getSession(r)
	if err != nil {
		respondError(w, 401, err.Error())
		return
	}
	cs := cloudStackClient(s)
	p := cs.User.NewSetupUserTwoFactorAuthenticationParams()
	p.SetEnable(false)
	p.SetProvider("TOTP")
	_, err = cs.User.SetupUserTwoFactorAuthentication(p)
	if err != nil {
		respondError(w, 502, fmt.Sprintf("Cloud error: %v", err))
		return
	}
	respondJSON(w, 200, map[string]string{"status": "disabled"})
}

// --- helpers ---

func marshalJSON(v interface{}) []byte {
	b, _ := json.Marshal(v)
	return b
}

func parseInt(s string) int {
	var n int
	fmt.Sscanf(s, "%d", &n)
	return n
}

func main() {
	loadSessions()
	go func() {
		for {
			time.Sleep(10 * time.Minute)
			sessionsMu.Lock()
			for k, s := range sessions {
				if time.Since(s.Created) > 24*time.Hour {
					delete(sessions, k)
				}
			}
			sessionsMu.Unlock()
			saveSessions()
		}
	}()
	initRedis()
	mux := http.NewServeMux()

	// Auth
	mux.HandleFunc("/api/login", handleLogin)
	mux.HandleFunc("/api/logout", handleLogout)

	// Compute
	mux.HandleFunc("/api/compute/instances", handleListInstances)
	mux.HandleFunc("/api/compute/instances/group/", handleUpdateInstanceGroup)
	mux.HandleFunc("/api/compute/instances/", func(w http.ResponseWriter, r *http.Request) {
		parts := strings.Split(r.URL.Path, "/")
		if len(parts) >= 5 {
			action := parts[3]
			handleInstanceAction(w, r, action)
			return
		}
		respondError(w, 400, "invalid path")
	})
	mux.HandleFunc("/api/compute/start/", func(w http.ResponseWriter, r *http.Request) {
		handleInstanceAction(w, r, "start")
	})
	mux.HandleFunc("/api/compute/stop/", func(w http.ResponseWriter, r *http.Request) {
		handleInstanceAction(w, r, "stop")
	})
	mux.HandleFunc("/api/compute/reboot/", func(w http.ResponseWriter, r *http.Request) {
		handleInstanceAction(w, r, "reboot")
	})
	mux.HandleFunc("/api/compute/destroy/", func(w http.ResponseWriter, r *http.Request) {
		handleInstanceAction(w, r, "destroy")
	})
	mux.HandleFunc("/api/compute/resetpassword/", handleResetPassword)
	mux.HandleFunc("/api/compute/resize/", handleResizeInstance)
	mux.HandleFunc("/api/compute/serviceofferings", handleListServiceOfferings)
	mux.HandleFunc("/api/compute/templates", func(w http.ResponseWriter, r *http.Request) {
		switch r.Method {
		case http.MethodPost:
			handleRegisterTemplate(w, r)
		default:
			handleListTemplates(w, r)
		}
	})
	mux.HandleFunc("/api/compute/deploy", handleDeployInstance)
	mux.HandleFunc("/api/compute/diskofferings", handleListDiskOfferings)
	mux.HandleFunc("/api/compute/groups", handleListGroups)
	mux.HandleFunc("/api/network/vpcofferings", handleListVPCOfferings)
	mux.HandleFunc("/api/network/networkofferings", handleListNetworkOfferings)

	// Network
	mux.HandleFunc("/api/network/vpcs", func(w http.ResponseWriter, r *http.Request) {
		switch r.Method {
		case http.MethodGet:
			handleListVPCs(w, r)
		case http.MethodPost:
			handleCreateVPC(w, r)
		default:
			respondError(w, 405, "method not allowed")
		}
	})
	mux.HandleFunc("/api/network/firewall", func(w http.ResponseWriter, r *http.Request) {
		switch r.Method {
		case http.MethodGet:
			handleListFirewallRules(w, r)
		case http.MethodPost:
			handleCreateFirewallRule(w, r)
		default:
			respondError(w, 405, "method not allowed")
		}
	})
	mux.HandleFunc("/api/network/loadbalancers", handleListLoadBalancers)
	mux.HandleFunc("/api/network/networks", func(w http.ResponseWriter, r *http.Request) {
		switch r.Method {
		case http.MethodGet:
			handleListNetworks(w, r)
		case http.MethodPost:
			handleCreateNetwork(w, r)
		default:
			respondError(w, 405, "method not allowed")
		}
	})

	// Storage
	mux.HandleFunc("/api/storage/volumes", func(w http.ResponseWriter, r *http.Request) {
		switch r.Method {
		case http.MethodGet:
			handleListVolumes(w, r)
		case http.MethodPost:
			handleCreateVolume(w, r)
		default:
			respondError(w, 405, "method not allowed")
		}
	})
	mux.HandleFunc("/api/storage/buckets", handleListBuckets)

	// Projects
	mux.HandleFunc("/api/signup", handleSignup)
	mux.HandleFunc("/api/projects", handleListProjects)
	mux.HandleFunc("/api/projects/create", handleCreateProject)

	// Infrastructure
	mux.HandleFunc("/api/infra/zones", handleListZones)

	// FinOps
	mux.HandleFunc("/api/finops/usage", handleListUsageRecords)

	// DNS (PowerDNS)
	mux.HandleFunc("/api/dns/zones", func(w http.ResponseWriter, r *http.Request) {
		switch r.Method {
		case http.MethodGet:
			handleListDNSZones(w, r)
		case http.MethodPost:
			handleCreateDNSZone(w, r)
		default:
			respondError(w, 405, "method not allowed")
		}
	})
	mux.HandleFunc("/api/dns/zones/", func(w http.ResponseWriter, r *http.Request) {
		if strings.HasSuffix(r.URL.Path, "/records") {
			switch r.Method {
			case http.MethodGet:
				handleListDNSRecords(w, r)
			case http.MethodPost:
				handleCreateDNSRecord(w, r)
			default:
				respondError(w, 405, "method not allowed")
			}
			return
		}
		if strings.Contains(r.URL.Path, "/records/") {
			switch r.Method {
			case http.MethodDelete:
				handleDeleteDNSRecord(w, r)
			case http.MethodPut:
				handleUpdateDNSRecord(w, r)
			default:
				respondError(w, 405, "method not allowed")
			}
			return
		}
		switch r.Method {
		case http.MethodGet:
			handleGetDNSZone(w, r)
		case http.MethodDelete:
			handleDeleteDNSZone(w, r)
		default:
			respondError(w, 405, "method not allowed")
		}
	})

	// Settings
	mux.HandleFunc("/api/ssh-keys", func(w http.ResponseWriter, r *http.Request) {
		switch r.Method {
		case http.MethodGet:
			handleListSSHKeys(w, r)
		case http.MethodPost:
			handleRegisterSSHKey(w, r)
		default:
			respondError(w, 405, "method not allowed")
		}
	})
	mux.HandleFunc("/api/ssh-keys/", handleDeleteSSHKey)

	// IAM
	mux.HandleFunc("/api/iam/users", func(w http.ResponseWriter, r *http.Request) {
		switch r.Method {
		case http.MethodGet:
			handleListUsers(w, r)
		case http.MethodPost:
			handleCreateUser(w, r)
		default:
			respondError(w, 405, "method not allowed")
		}
	})
	mux.HandleFunc("/api/iam/roles", func(w http.ResponseWriter, r *http.Request) {
		switch r.Method {
		case http.MethodGet:
			handleListRoles(w, r)
		case http.MethodPost:
			handleCreateRole(w, r)
		default:
			respondError(w, 405, "method not allowed")
		}
	})
	mux.HandleFunc("/api/iam/accounts", func(w http.ResponseWriter, r *http.Request) {
		switch r.Method {
		case http.MethodGet:
			handleListAccounts(w, r)
		case http.MethodPost:
			handleCreateAccount(w, r)
		default:
			respondError(w, 405, "method not allowed")
		}
	})

	// --- Serverless (OpenWhisk) ---
	openwhiskURL := os.Getenv("OPENWHISK_URL")
	if openwhiskURL == "" {
		openwhiskURL = "http://10.124.200.13:3233"
	}
	openwhiskAuth := os.Getenv("OPENWHISK_AUTH")
	if openwhiskAuth == "" {
		openwhiskAuth = "MjNiYzQ2YjEtNzFmNi00ZWQ1LThjNTQtODE2YWE0ZjhjNTAyOjEyM3pPM3haQ0xyTU42djJCS0sxZFhZRnBYbFBrY2NPRnFtMTJDZEFzTWdSVTRWck5aOWx5R1ZDR3VNREdJd1A="
	}
	openwhiskNamespace := os.Getenv("OPENWHISK_NAMESPACE")
	if openwhiskNamespace == "" {
		openwhiskNamespace = "guest"
	}

	mux.HandleFunc("/api/serverless/functions", func(w http.ResponseWriter, r *http.Request) {
		s, err := getSession(r)
		if err != nil {
			respondError(w, 401, "not authenticated")
			return
		}
		_ = s
		switch r.Method {
		case http.MethodGet:
			req, _ := http.NewRequest("GET", fmt.Sprintf("%s/api/v1/namespaces/%s/actions", openwhiskURL, openwhiskNamespace), nil)
			req.Header.Set("Authorization", "Basic "+openwhiskAuth)
			resp, err := http.DefaultClient.Do(req)
			if err != nil {
				respondError(w, 502, "openwhisk unavailable")
				return
			}
			defer resp.Body.Close()
			body, _ := io.ReadAll(resp.Body)
			w.Header().Set("Content-Type", "application/json")
			w.WriteHeader(resp.StatusCode)
			w.Write(body)
		case http.MethodPost:
			var bodyReq map[string]interface{}
			if err := json.NewDecoder(r.Body).Decode(&bodyReq); err != nil {
				respondError(w, 400, "invalid request body")
				return
			}
			// Convert timeout from seconds to milliseconds if needed
			if limits, ok := bodyReq["limits"].(map[string]interface{}); ok {
				if timeout, ok := limits["timeout"]; ok {
					switch v := timeout.(type) {
					case float64:
						if v < 1000 {
							limits["timeout"] = v * 1000
						}
					}
				}
			}
			name, _ := bodyReq["name"].(string)
			delete(bodyReq, "name")
			bodyBytes, _ := json.Marshal(bodyReq)
			req, _ := http.NewRequest("PUT", fmt.Sprintf("%s/api/v1/namespaces/%s/actions/%s?overwrite=true", openwhiskURL, openwhiskNamespace, name), bytes.NewReader(bodyBytes))
			req.Header.Set("Authorization", "Basic "+openwhiskAuth)
			req.Header.Set("Content-Type", "application/json")
			resp, err := http.DefaultClient.Do(req)
			if err != nil {
				respondError(w, 502, "openwhisk unavailable")
				return
			}
			defer resp.Body.Close()
			body, _ := io.ReadAll(resp.Body)
			w.Header().Set("Content-Type", "application/json")
			w.WriteHeader(resp.StatusCode)
			w.Write(body)
		default:
			respondError(w, 405, "method not allowed")
		}
	})

	mux.HandleFunc("/api/serverless/functions/", func(w http.ResponseWriter, r *http.Request) {
		s, err := getSession(r)
		if err != nil {
			respondError(w, 401, "not authenticated")
			return
		}
		_ = s
		name := strings.TrimPrefix(r.URL.Path, "/api/serverless/functions/")
		parts := strings.SplitN(name, "/", 2)
		actionName := parts[0]
		subPath := ""
		if len(parts) > 1 {
			subPath = "/" + parts[1]
		}

		if subPath == "/invoke" && r.Method == http.MethodPost {
			var payload map[string]interface{}
			json.NewDecoder(r.Body).Decode(&payload)
			bodyBytes, _ := json.Marshal(payload)
			target := fmt.Sprintf("%s/api/v1/namespaces/%s/actions/%s?blocking=true", openwhiskURL, openwhiskNamespace, actionName)
			req, _ := http.NewRequest("POST", target, bytes.NewReader(bodyBytes))
			req.Header.Set("Authorization", "Basic "+openwhiskAuth)
			req.Header.Set("Content-Type", "application/json")
			resp, err := http.DefaultClient.Do(req)
			if err != nil {
				respondError(w, 502, "openwhisk unavailable")
				return
			}
			defer resp.Body.Close()
			body, _ := io.ReadAll(resp.Body)
			w.Header().Set("Content-Type", "application/json")
			w.WriteHeader(resp.StatusCode)
			w.Write(body)
			return
		}

		if subPath == "/web" && r.Method == http.MethodGet {
			target := fmt.Sprintf("%s/api/v1/web/%s/default/%s", openwhiskURL, openwhiskNamespace, actionName)
			if params := r.URL.RawQuery; params != "" {
				target += "?" + params
			}
			req, _ := http.NewRequest("GET", target, nil)
			resp, err := http.DefaultClient.Do(req)
			if err != nil {
				respondError(w, 502, "openwhisk unavailable")
				return
			}
			defer resp.Body.Close()
			body, _ := io.ReadAll(resp.Body)
			w.Header().Set("Content-Type", resp.Header.Get("Content-Type"))
			w.WriteHeader(resp.StatusCode)
			w.Write(body)
			return
		}

		if r.Method == http.MethodGet {
			target := fmt.Sprintf("%s/api/v1/namespaces/%s/actions/%s", openwhiskURL, openwhiskNamespace, actionName)
			req, _ := http.NewRequest("GET", target, nil)
			req.Header.Set("Authorization", "Basic "+openwhiskAuth)
			resp, err := http.DefaultClient.Do(req)
			if err != nil {
				respondError(w, 502, "openwhisk unavailable")
				return
			}
			defer resp.Body.Close()
			body, _ := io.ReadAll(resp.Body)
			w.Header().Set("Content-Type", "application/json")
			w.WriteHeader(resp.StatusCode)
			w.Write(body)
			return
		}

		if r.Method == http.MethodDelete {
			target := fmt.Sprintf("%s/api/v1/namespaces/%s/actions/%s", openwhiskURL, openwhiskNamespace, actionName)
			req, _ := http.NewRequest("DELETE", target, nil)
			req.Header.Set("Authorization", "Basic "+openwhiskAuth)
			resp, err := http.DefaultClient.Do(req)
			if err != nil {
				respondError(w, 502, "openwhisk unavailable")
				return
			}
			defer resp.Body.Close()
			body, _ := io.ReadAll(resp.Body)
			w.Header().Set("Content-Type", "application/json")
			w.WriteHeader(resp.StatusCode)
			w.Write(body)
			return
		}

		respondError(w, 405, "method not allowed")
	})

	// Activities
	mux.HandleFunc("/api/activities", handleListActivities)

	// Resource Limits
	mux.HandleFunc("/api/limits", handleListLimits)

	// MFA (TOTP)
	mux.HandleFunc("/api/mfa/setup", handleMFASetup)
	mux.HandleFunc("/api/mfa/verify", handleMFAVerify)
	mux.HandleFunc("/api/mfa/disable", handleMFADisable)

	// Session validate
	mux.HandleFunc("/api/session", func(w http.ResponseWriter, r *http.Request) {
		s, err := getSession(r)
		if err != nil {
			respondError(w, 401, "not authenticated")
			return
		}
		respondJSON(w, 200, map[string]interface{}{
			"authenticated": true,
			"username":      s.Account,
			"roleType":      s.RoleType,
		})
	})

	// Health check
	mux.HandleFunc("/api/health", func(w http.ResponseWriter, r *http.Request) {
		respondJSON(w, 200, map[string]string{"status": "ok"})
	})

	port := os.Getenv("API_PORT")
	if port == "" {
		port = "8081"
	}
	handler := corsMiddleware(mux)
	log.Printf("Starting API proxy on :%s", port)
	if err := http.ListenAndServe(":"+port, handler); err != nil {
		log.Fatal(err)
	}
}
