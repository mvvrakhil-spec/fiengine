#!/bin/bash
# Push finEngine to https://github.com/mvvrakhil-spec/fiengine

set -e
cd "$(dirname "$0")"

echo "Initializing git..."
git init

echo "Staging files..."
git add .

echo "Creating initial commit..."
git commit -m "Initial commit: FinEngine - financial planning and goal simulator"

echo "Adding remote and pushing..."
git branch -M main
git remote add origin https://github.com/mvvrakhil-spec/fiengine.git
git push -u origin main

echo "Done. Repository: https://github.com/mvvrakhil-spec/fiengine"
