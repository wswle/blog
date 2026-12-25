import type { APIRoute } from "astro";
import { postSearchRecord } from "../../build/search-index";
import { getPosts } from "../../utils/blog";

export const GET: APIRoute = async () => Response.json((await getPosts()).map(postSearchRecord));
