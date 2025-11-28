#!/bin/bash

echo "🔥 Firebase Migration Script"
echo "============================"
echo ""

cd /Users/amjadh/Attendance/server

# Check if Firebase files exist
if [ ! -f "firebase-config.js" ]; then
    echo "❌ Error: Firebase files not found!"
    echo "Please make sure you're in the correct directory."
    exit 1
fi

echo "📦 Backing up SQLite files..."

# Backup SQLite files
if [ -f "index.js" ]; then
    cp index.js index-sqlite.js
    echo "✓ Backed up server/index.js → index-sqlite.js"
fi

if [ -f "routes/auth.js" ]; then
    cp routes/auth.js routes/auth-sqlite.js
    echo "✓ Backed up routes/auth.js → auth-sqlite.js"
fi

if [ -f "routes/admin.js" ]; then
    cp routes/admin.js routes/admin-sqlite.js
    echo "✓ Backed up routes/admin.js → admin-sqlite.js"
fi

if [ -f "routes/staff.js" ]; then
    cp routes/staff.js routes/staff-sqlite.js
    echo "✓ Backed up routes/staff.js → staff-sqlite.js"
fi

echo ""
echo "🔄 Activating Firebase files..."

# Copy Firebase files to active locations
cp index-firebase.js index.js
echo "✓ Activated server/index.js (Firebase version)"

cp routes/auth-firebase.js routes/auth.js
echo "✓ Activated routes/auth.js (Firebase version)"

cp routes/admin-firebase.js routes/admin.js
echo "✓ Activated routes/admin.js (Firebase version)"

cp routes/staff-firebase.js routes/staff.js
echo "✓ Activated routes/staff.js (Firebase version)"

cd ..

echo ""
echo "✅ Migration complete!"
echo ""
echo "📋 Next steps:"
echo "1. Make sure firebase-service-account.json is in the project root"
echo "2. Restart server: node server/index.js"
echo "3. Test at http://localhost:5174"
echo ""
echo "See walkthrough.md for detailed Firebase Console setup!"
