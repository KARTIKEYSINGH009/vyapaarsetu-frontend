// Optional browser Prompt API. Only interpret intent; the model cannot create
// facts, write amounts, choose a recipient, or execute an approval.
interface DeviceModel {
  availability: () => Promise<string>;
  create: (opts: {
    signal: AbortSignal;
  }) => Promise<{
    prompt: (message: string, opts: { signal: AbortSignal }) => Promise<string>;
    destroy: () => void;
  }>;
}
const intents = [
  "Find customers",
  "Find suppliers",
  "Draft a customer message",
  "Draft a supplier enquiry",
  "Check a deal for safety",
  "Check my margin",
  "Check for pooling",
  "Prepare a quotation",
  "Prepare a follow-up",
  "Review today’s work",
];
export async function localIntent(input: string) {
  const model = (window as Window & { LanguageModel?: DeviceModel }).LanguageModel;
  if (!model || input.length > 600) return;
  let session: Awaited<ReturnType<DeviceModel["create"]>> | undefined;
  try {
    const signal = AbortSignal.timeout(6000);
    if ((await model.availability()) !== "available") return;
    session = await model.create({ signal });
    const label = await session.prompt(
      `Classify the business owner's request. Return only the exact matching label or Unknown. If ambiguous or unrelated return Unknown. Labels: ${intents.join("; ")}. Request: ${JSON.stringify(input)}`,
      { signal },
    );
    return intents.find((i) => i.toLowerCase() === label.trim().toLowerCase());
  } catch {
    return undefined;
  } finally {
    session?.destroy();
  }
}
