const fs = require('fs');
const path = require('path');

function walkDir(dir, callback) {
    fs.readdirSync(dir).forEach(f => {
        let dirPath = path.join(dir, f);
        let isDirectory = fs.statSync(dirPath).isDirectory();
        isDirectory ? walkDir(dirPath, callback) : callback(path.join(dir, f));
    });
}

function processFile(filePath) {
    if (!filePath.endsWith('.jsx') && !filePath.endsWith('.tsx') && !filePath.endsWith('.js')) return;
    
    let content = fs.readFileSync(filePath, 'utf8');
    let modified = false;

    // Fix standard const itemsPerPage = X;
    content = content.replace(/(const\s+(?:itemsPerPage|ITEMS_PER_PAGE)\s*=\s*)(\d+)/g, (match, prefix, numStr) => {
        let num = parseInt(numStr, 10);
        if (num < 25) {
            modified = true;
            return `${prefix}25`;
        }
        return match;
    });

    // Fix useServerPagination itemsPerPage: X,
    content = content.replace(/(itemsPerPage\s*:\s*)(\d+)/g, (match, prefix, numStr) => {
        let num = parseInt(numStr, 10);
        if (num < 25) {
            modified = true;
            return `${prefix}25`;
        }
        return match;
    });

    if (modified) {
        fs.writeFileSync(filePath, content, 'utf8');
        console.log(`Updated itemsPerPage limit in: ${filePath}`);
    }
}

walkDir(path.join(__dirname, 'src', 'components'), processFile);
console.log("Pagination limits standardization completed.");
