/**
 * Số liệu mặc định của công cụ ước tính, đọc lúc khởi động. CHỈ dùng ở máy chủ vì có giá nhập.
 *
 * Thứ tự ưu tiên: biến môi trường CALC_DEFAULTS_FILE, rồi config/calculator.defaults.json (số thật,
 * không đưa lên git), cuối cùng là tệp mẫu đi kèm mã nguồn.
 */
import fs from 'node:fs'
import path from 'node:path'

const CANDIDATES = [process.env.CALC_DEFAULTS_FILE, 'config/calculator.defaults.json', 'config/calculator.defaults.example.json']

function load(): any {
  for (const candidate of CANDIDATES) {
    if (!candidate) continue
    const file = path.resolve(process.cwd(), candidate)
    if (fs.existsSync(file)) return JSON.parse(fs.readFileSync(file, 'utf8'))
  }
  throw new Error('Không tìm thấy tệp số liệu công cụ ước tính trong thư mục config/.')
}

export const DEFAULT_CONFIG = load()
