// Basic content checks complement MIME and extension validation; not malware scanning.
export function hasFileHeader(type: string, bytes: Uint8Array): boolean {
  const starts = (header: number[]) => header.every((value, index) => bytes[index] === value);
  switch (type) {
    case 'application/pdf':
      return starts([37, 80, 68, 70, 45]);
    case 'image/png':
      return starts([137, 80, 78, 71, 13, 10, 26, 10]);
    case 'image/jpeg':
      return starts([255, 216, 255]);
    default:
      return false;
  }
}
