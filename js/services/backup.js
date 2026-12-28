// A player's progress as a code to copy and paste: a backup, or the way to
// another address or device. It is the save itself, zipped. Zipping adds a
// checksum, so a code that was cut short or changed is never taken for whole.
const MARK = 'ARCANA:';

const through = async (bytes, stream) => new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer());

export async function toCode(save) {
  const zipped = await through(new TextEncoder().encode(JSON.stringify(save)), new CompressionStream('gzip'));
  return MARK + btoa(Array.from(zipped, byte => String.fromCharCode(byte)).join('')).replace(/=+$/, '');
}

// The save, or an error whose `code` is 'damaged'.
export async function fromCode(text) {
  const code = text.replace(/\s/g, ''); // messages wrap long lines
  try {
    if (!code.startsWith(MARK)) throw new Error('no mark');
    const zipped = Uint8Array.from(atob(code.slice(MARK.length)), letter => letter.charCodeAt(0));
    return JSON.parse(new TextDecoder().decode(await through(zipped, new DecompressionStream('gzip'))));
  } catch {
    throw Object.assign(new Error('Not a whole backup code'), { code: 'damaged' });
  }
}
