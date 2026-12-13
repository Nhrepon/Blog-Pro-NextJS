import { db } from "@/db";
import { categories } from "@/db/schema";
import { PageHead } from "@/components/Dash";
import { PostForm } from "@/components/PostForm";
import { auth } from "@/auth";
import { scoreCtxForUser } from "@/lib/scorectx";
export default async function New() {
  return <><PageHead title="New post" /><PostForm cats={await db.select().from(categories)} ctx={await scoreCtxForUser(Number((await auth())!.user.id))} /></>;
}
