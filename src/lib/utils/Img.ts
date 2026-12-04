export function getImageUrl(images: readonly { url: string }[] | null | undefined) {
  return images?.[0]?.url;
}