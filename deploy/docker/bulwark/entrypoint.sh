#!/bin/bash
set -e

# Apply Unifique branding to Bulwark
if [ -d "/app/branding" ]; then
    echo "Aplicando branding da UNIFIQUE WORKSPACE..."
    
    # Copy main logo to Bulwark static assets directory
    if [ -f "/app/branding/unifique-workspace.svg" ]; then
        cp /app/branding/unifique-workspace.svg /bulwark/static/logo.svg
    fi
    
    # Copy mail logo specific
    if [ -f "/app/branding/uw-mail-logo.svg" ]; then
        cp /app/branding/uw-mail-logo.svg /bulwark/static/uw-mail-logo.svg
    fi
    
    # Copy mail icon specific
    if [ -f "/app/branding/uw-mail-icon.svg" ]; then
        cp /app/branding/uw-mail-icon.svg /bulwark/static/uw-mail-icon.svg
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