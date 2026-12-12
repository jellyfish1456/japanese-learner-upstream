import Furigana from "./Furigana";
import { isChinese, rubyFromMarkup, stripRuby } from "../lib/aiChat";

/** Japanese with furigana: the model's 漢字《かな》 readings if present, otherwise the dictionary guess. */
export default function JaText({ text, lang }: { text: string; lang: "ja" | "de" }) {
  // German, or the learner typed Chinese → no Japanese readings
  if (lang !== "ja" || isChinese(stripRuby(text), lang)) return <>{stripRuby(text)}</>;
  const html = rubyFromMarkup(text);
  return html ? <span dangerouslySetInnerHTML={{ __html: html }} /> : <Furigana text={text} />;
}
