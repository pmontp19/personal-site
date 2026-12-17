import { network, pages } from "../utils/network";
export async function GET() {
  return Response.json([
    ...pages,
    ...(await network()).map(({ title, url, description, tags }) => ({
      title,
      url,
      description: description + " " + tags.join(" "),
    })),
  ]);
}
