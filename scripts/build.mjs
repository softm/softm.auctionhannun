import { cp, mkdir, rm, access } from "node:fs/promises";
import { dirname } from "node:path";
import { validateData } from "./validate-data.mjs";

const { manifest, catalog } = await validateData();
const onbid = await validateData("data/onbid");
let movable = null;
try { await access("data/onbid-movable/manifest.json"); movable = await validateData("data/onbid-movable"); } catch (error) { if (error?.code !== "ENOENT") throw error; }
for (let attempt = 0; attempt < 3; attempt += 1) {
  try {
    await rm("dist", { recursive: true, force: true, maxRetries: 2, retryDelay: 50 });
    break;
  } catch (error) {
    if (error?.code !== "ENOTEMPTY" || attempt === 2) throw error;
    await new Promise(resolve => setTimeout(resolve, 100));
  }
}
await mkdir("dist/data", { recursive: true });
await mkdir("dist/assets", { recursive: true });
await Promise.all([
  cp("index.html", "dist/index.html"),
  cp("privacy.html", "dist/privacy.html"),
  ...["account.css", "workspace-store.js", "cloud-workspace.js", "social-config.js", "auth-callback.html", "auth-callback.js", "cloudflare-auction.js", "cloudflare-auction-sdk.mjs"].map(file => cp(file, `dist/${file}`)),
  ...["firebase-config.js", "account.js", "api-config.js", "adfit-config.js", "adfit.js"].map(file => cp(file, `dist/${file}`)),
  ...["data-status.html", "data-status.css", "data-status.js"].map(file => cp(file, `dist/${file}`)),
  cp("manifest.webmanifest", "dist/manifest.webmanifest"),
  ...["shell-update-0.4.57.js","hannun-pwa.js","hannun-pwa.css","sw.js","icon-192.png","icon-512.png","apple-touch-icon.png"].map(file => cp(file, `dist/${file}`)),
  cp("styles.css", "dist/styles.css"),
  cp("explore-0.4.47.js", "dist/explore-0.4.47.js"),
  cp("link-actions-0.4.46.js", "dist/link-actions-0.4.46.js"),
  cp("location-help-0.4.55.js", "dist/location-help-0.4.55.js"),
  cp("region-fallback-0.4.56.js", "dist/region-fallback-0.4.56.js"),
  cp("required-filter-0.4.64.js", "dist/required-filter-0.4.64.js"),
  cp("app.js", "dist/app.js"),
  cp("auction-utils.js", "dist/auction-utils.js"),
  cp("case-editor.js", "dist/case-editor.js"),
  cp("case-flow.js", "dist/case-flow.js"),
  cp("list-map-sync.js", "dist/list-map-sync.js"),
  ...["auction-data.js", "auction-map.js", "vworld-map.js", "parcel-api.js", "parcel-utils.js", "map-config.js"].map(file => cp(file, `dist/${file}`)),
  cp("assets/app-icon.svg", "dist/assets/app-icon.svg"),
  ...["auctions.json", "manifest.json", "collection-status.json"].map(file => cp(`data/${file}`, `dist/data/${file}`)),
  cp("robots.txt", "dist/robots.txt"),
  cp("sitemap.xml", "dist/sitemap.xml"),
  cp("google3963d25075aa9810.html", "dist/google3963d25075aa9810.html"),
  cp("naver89a42f2d2fe24833253a694550e72d3c.html", "dist/naver89a42f2d2fe24833253a694550e72d3c.html")
]);
for (const file of [manifest.catalogFile, ...catalog.items.map(item => item.detailFile).filter(Boolean)]) {
  await mkdir(dirname(`dist/data/${file}`), { recursive: true });
  await cp(`data/${file}`, `dist/data/${file}`);
}
for (const file of ["auctions.json", "manifest.json", "collection-status.json", onbid.manifest.catalogFile, ...onbid.catalog.items.map(item => item.detailFile).filter(Boolean)]) {
  await mkdir(dirname(`dist/data/onbid/${file}`), { recursive: true });
  await cp(`data/onbid/${file}`, `dist/data/onbid/${file}`);
}
if (movable) {
  for (const file of ["auctions.json", "manifest.json", "collection-status.json", movable.manifest.catalogFile, ...movable.catalog.items.map(item => item.detailFile).filter(Boolean)]) {
    await mkdir(dirname(`dist/data/onbid-movable/${file}`), { recursive: true });
    await cp(`data/onbid-movable/${file}`, `dist/data/onbid-movable/${file}`);
  }
}
console.log("GitHub Pages 산출물 생성 완료: dist/");

// Version UI assets independently of scheduled data snapshots.
{
  const io = await import('node:fs/promises');
  const {createHash} = await import('node:crypto');
  const digest = createHash('sha256');
  const dist = new URL('../dist/',import.meta.url);
  const visit = async base => {
    const entries = await io.readdir(new URL(base,dist),{withFileTypes:true});
    for (const e of entries.sort((a,b)=>a.name.localeCompare(b.name))) {
      const name = base + e.name;
      if (e.isDirectory() && ['js','css','lib','shared'].includes(e.name)) await visit(name+'/');
      if (e.isFile() && /\.(?:html|css|m?js)$/.test(name) && !name.endsWith('runtime-config.js'))
        digest.update(name+'\0').update(await io.readFile(new URL(name,dist)));
    }
  };
  await visit('');
  const worker = new URL('sw.js',dist);
  const body = await io.readFile(worker,'utf8');
  await io.writeFile(worker,body.replace('auto057', 'auto057-'+digest.digest('hex').slice(0,16)));
}
