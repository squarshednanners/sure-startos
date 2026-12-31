// Stands in for Mempool in tools/test-admin.sh: answers one address lookup.
import http from 'node:http'

http
  .createServer((req, res) => {
    const found = req.url.startsWith('/api/address/')
    res.writeHead(found ? 200 : 404, { 'content-type': 'application/json' })
    res.end(JSON.stringify({ stub: found }))
  })
  .listen(39100, '127.0.0.1')
