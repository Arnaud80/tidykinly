// A tombstone prevents older clients from reaching a generation provider.
export function retiredHouseImages(_request, response) {
  response.setHeader('Cache-Control', 'no-store');
  response.setHeader('Content-Type', 'application/json');
  response.statusCode = 410;
  response.end(JSON.stringify({ error: 'feature_retired' }));
}
