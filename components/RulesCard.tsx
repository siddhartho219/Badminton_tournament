import { Card, Section } from "@/components/ui";

export function RulesCard() {
  const rules = [
    "প্রতি ম্যাচে একটি গেম, ১৫ পয়েন্ট। আগে ১৫ ছুঁলেই জয়, ডিউস নেই।",
    "কোনো দল ১৪ পয়েন্টে থাকলে প্রতিপক্ষ র‍্যালি জিতলে প্রতিপক্ষ ১ পয়েন্ট পায়, আর ১৪-র দলটি ১৩-তে নেমে আসে।",
    "১৩ পয়েন্ট = হোপ বল, ১৪ পয়েন্ট = গেম বল।",
    "প্রতিটি দল পরপর ২টি করে সার্ভ পায়।",
    "গ্রুপে জয় সংখ্যা → (দুই দলের টাইতে) মুখোমুখি ফল → পয়েন্ট ব্যবধান → মোট পয়েন্ট → প্লে-অফ।",
    "প্রতি গ্রুপের সেরা ২ দল সেমিফাইনালে: A১ বনাম B২, B১ বনাম A২।",
  ];
  return (
    <Card padding="lg">
      <Section title="খেলার নিয়ম" rule>
        <ul className="space-y-3 text-[0.95rem] text-muted">
          {rules.map((r) => (
            <li key={r} className="flex items-start gap-3">
              <span aria-hidden className="mt-2 inline-block size-1.5 shrink-0 rounded-full bg-volt" />
              <span>{r}</span>
            </li>
          ))}
        </ul>
      </Section>
    </Card>
  );
}
