import { silverBrute } from '../engine/silver'
import type { Silver } from '../engine/model'
self.onmessage = (event: MessageEvent<Silver>) =>
  self.postMessage(silverBrute(event.data))
