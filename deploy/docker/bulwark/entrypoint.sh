#!/bin/bash
set -e

# Apply Unifique branding to Bulwark
if [ -d "/app/branding" ]; then
    echo "Aplicando branding da Unify Workspace..."
    
    # Copy logo to Bulwark static assets directory
    if [ -f "/app/branding/univariate-workspace.svg" ]; then
        cp /app/branding/univariate-workspace.svg /bulwark/static/logo.svg
    fi
    
    # Apply color palette if config exists
    if [ -f "/app/branding/palette.css" ]; then
        cp /app/branding/palette.css /bulwark/static/palette.css
    fi
    
    # Apply custom theme if exists
    if [ -f "/app/branding/theme.conf" ]; then
        cp /app/branding/theme.conf /bulwark/etc/theme.conf
    fi
fi

# Start Bulwark
exec bulwark "$@"