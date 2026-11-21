export type TranslationJob = {
  id: string;
  sourceLanguage: string;
  targetLanguage: string;
  text: string;
};

export async function translateText(
  job: TranslationJob,
  apiKey: string,
  request: typeof fetch = fetch,
): Promise<string> {
  const response = await request(
    "https://translation.googleapis.com/language/translate/v2",
    {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Goog-Api-Key": apiKey },
      body: JSON.stringify({
        q: job.text,
        source: job.sourceLanguage,
        target: job.targetLanguage,
        format: "text",
        model: "nmt",
      }),
      signal: AbortSignal.timeout(20000),
    },
  );
  if (!response.ok)
    throw new Error(`Translation provider returned HTTP ${response.status}`);
  const result = (await response.json()) as {
    data?: { translations?: { translatedText?: string }[] };
  };
  const text = result.data?.translations?.[0]?.translatedText;
  if (typeof text !== "string" || !text.trim() || [...text.trim()].length > 120)
    throw new Error("Invalid translation response");
  return text.trim();
}
