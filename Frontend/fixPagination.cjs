const fs = require('fs');
const path = require('path');

const standardProps = `
          containerClassName={"pagination flex flex-row items-center space-x-2 text-xs"}
          pageClassName={"px-3 py-1 rounded-sm cursor-pointer hover:bg-gray-200 transition-colors"}
          previousClassName={"px-3 py-1 rounded-sm cursor-pointer hover:bg-gray-200 transition-colors"}
          previousLinkClassName={"text-gray-700"}
          nextClassName={"px-3 py-1 rounded-sm cursor-pointer hover:bg-gray-200 transition-colors"}
          nextLinkClassName={"text-gray-700"}
          breakClassName={"px-3 py-1"}
          breakLinkClassName={"text-gray-700"}
          activeClassName={"bg-orange-600 text-white hover:bg-orange-700"}
          disabledClassName={"opacity-50 cursor-not-allowed"}
`;

function walkDir(dir, callback) {
    fs.readdirSync(dir).forEach(f => {
        let dirPath = path.join(dir, f);
        let isDirectory = fs.statSync(dirPath).isDirectory();
        isDirectory ? walkDir(dirPath, callback) : callback(path.join(dir, f));
    });
}

const stylingProps = [
    'containerClassName',
    'pageClassName',
    'previousClassName',
    'previousLinkClassName',
    'nextClassName',
    'nextLinkClassName',
    'breakClassName',
    'breakLinkClassName',
    'activeClassName',
    'disabledClassName'
];

function processFile(filePath) {
    if (!filePath.endsWith('.jsx') && !filePath.endsWith('.tsx')) return;
    
    let content = fs.readFileSync(filePath, 'utf8');
    if (!content.includes('<ReactPaginate')) return;

    let modified = false;

    // Use regex to find all <ReactPaginate ... /> blocks
    // We assume the tag ends with />
    const reactPaginateRegex = /<ReactPaginate([^]*?)\/>/g;
    content = content.replace(reactPaginateRegex, (match, innerProps) => {
        let newProps = innerProps;
        
        // Remove all existing styling props using regex
        stylingProps.forEach(prop => {
            // matches prop={...} or prop="..." 
            const propRegex = new RegExp(`\\s+${prop}=\\{[^}]+\\}|\\s+${prop}="[^"]+"`, 'g');
            newProps = newProps.replace(propRegex, '');
        });

        // Let's also standardize marginPagesDisplayed={2} and pageRangeDisplayed={5}
        newProps = newProps.replace(/\s+marginPagesDisplayed=\{[^}]+\}/g, '');
        newProps = newProps.replace(/\s+pageRangeDisplayed=\{[^}]+\}/g, '');
        
        newProps = newProps + `\n          marginPagesDisplayed={2}\n          pageRangeDisplayed={5}\n` + standardProps + '        ';
        modified = true;
        return `<ReactPaginate${newProps}/>`;
    });

    if (modified) {
        fs.writeFileSync(filePath, content, 'utf8');
        console.log(`Updated pagination in: ${filePath}`);
    }
}

walkDir(path.join(__dirname, 'src', 'components'), processFile);
console.log("Pagination standardization completed.");
