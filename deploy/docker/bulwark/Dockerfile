FROM bulwark/bulwark:latest

# UNIFIQUE WORKSPACE Branding
LABEL org.opencontainers.image.title="Unifique Bulwark"
LABEL org.opencontainers.image.description="Bulwark personalizado para UNIFIQUE WORKSPACE"
LABEL org.opencontainers.image.version="1.0.0"
LABEL com.unifique.branding="true"
LABEL com.unifique.version="1.0"

# Copy branding assets
COPY ./branding /app/branding

# Set environment variables for branding
ENV UNIFIQUE_BRANDING="true"
ENV UNIFIQUE_COMPANY="UNIFIQUE WORKSPACE"
ENV UNIFIQUE_COMPANY_URL="https://unifique.workspace"

# Custom startup to apply branding
COPY ./entrypoint.sh /usr/local/bin/entrypoint.sh
RUN chmod +x /usr/local/bin/entrypoint.sh
ENTRYPOINT ["/usr/local/bin/entrypoint.sh"]

EXPOSE 8080