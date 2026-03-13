#!/bin/bash
echo "=========================================="
echo "  InternHub - Setup Script (Mac/Linux)"
echo "=========================================="
echo ""
echo "[Step 1] Setting up database..."
echo "Enter your MySQL root password when prompted:"
mysql -u root -p < config/schema.sql
echo ""
echo "[Step 2] Starting InternHub server..."
node server.js
