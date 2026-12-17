# BuildSoftware ERP
 
Front-end demo of the BuildSoftware ERP suite. The remote backend has been replaced by a built-in mock API
(`src/mock`) that is seeded from `src/mock/data/db.json` and persists changes in the browser (localStorage).

```bash
npm install
npm run dev      # http://localhost:5176
npm run build
```

Demo logins (password = username unless noted): `admin / admin`, `riya / manager`, `karan / purchase`, `neha / inventory`.

Reset demo data from the browser console: `bswDemo.reset()`.
