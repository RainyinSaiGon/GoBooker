// The API has no artist artwork. Use the same decorative image for a show
// in search results, the seat picker, and saved bookings.
const photos = [
  "1501612780327-45045538702b",
  "1470229722913-7c0e2dbbafd3",
  "1470225620780-dba8ba36b745",
  "1459749411175-04bf5292ceea",
  "1524368535928-5b5e00ddc76b",
  "1506157786151-b8491531f063",
  "1493225457124-a3eb161ffa5f",
];

export default function Artwork({ name }: { name: string }) {
  const index = [...name].reduce((n, c) => n + c.charCodeAt(0), 0) % photos.length;
  return (
    <span
      aria-hidden="true"
      className="art"
      style={{ backgroundImage: `url(/shows/${photos[index]}.webp)` }}
    />
  );
}
