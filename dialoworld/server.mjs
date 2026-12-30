import http from 'node:http'
import {dialoWorld} from './integration.mjs'
http.createServer(dialoWorld()).listen(4173,'127.0.0.1')
