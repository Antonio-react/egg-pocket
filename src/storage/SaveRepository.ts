import type { SaveData } from '../game/types.ts'

export interface SaveRepository {
  load(): Promise<SaveData>
  save(data: SaveData): Promise<void>
}
