// The deployed host uses the same dashboard directly from src/server.
import { pathToFileURL } from 'node:url'
import { main } from '../src/server/realm-dashboard.js'

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main()
