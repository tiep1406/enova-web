export const LEAD_STATUS: Record<string, { label: string; tone: string }> = {
  new: { label: 'Mới', tone: 'blue' },
  contacted: { label: 'Đã gọi', tone: 'violet' },
  surveyed: { label: 'Đã khảo sát', tone: 'amber' },
  quoted: { label: 'Đã báo giá', tone: 'teal' },
  won: { label: 'Đã chốt', tone: 'green' },
  lost: { label: 'Không thành công', tone: 'gray' },
}
