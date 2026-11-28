const registry = 'https://grft.dev/01a223c7-d290-779b-8f1c-ae930aaa0b86__graftcode';
const pkgName = '@graft/npm-stocksync-orders';

async function main() {
  console.log('Fetching package metadata for', pkgName);
  const res = await fetch(`${registry}/${encodeURIComponent(pkgName)}`);
  console.log('Status:', res.status, res.statusText);
  if (!res.ok) {
    const text = await res.text();
    console.error('Error body:', text);
    return;
  }
  const json = await res.json();
  console.log('Versions available:', Object.keys(json.versions || {}));
  console.log('Dist-tags:', json['dist-tags']);
  const version = json['dist-tags']?.latest || '1.0.0';
  const tarballUrl = json.versions[version]?.dist?.tarball;
  console.log('Tarball URL:', tarballUrl);
}

main().catch(console.error);
