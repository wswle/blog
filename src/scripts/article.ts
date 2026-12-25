import { setupCodeCopy } from "./article/copy";
import { createArticleMessages } from "./article/messages";
import { setupReadingProgress } from "./article/progress";
import { setupSharing } from "./article/share";
import { setupTheme } from "./article/theme";

const article = document.querySelector<HTMLElement>("#post-article")!;
const message = createArticleMessages(article);
setupTheme(article);
setupReadingProgress(article);
setupCodeCopy(article, message);
setupSharing(article, message);
document.getElementById("article-actions")!.classList.remove("js-pending");
