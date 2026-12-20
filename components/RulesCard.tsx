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
    <section className="rounded-3xl border border-line bg-surface p-6">
      <h2 className="mb-3 text-xl font-bold">খেলার নিয়ম</h2>
      <ul className="space-y-2 text-[0.95rem] text-muted">
        {rules.map((r) => (
          <li key={r} className="flex gap-2">
            <span className="text-volt">▸</span>
            <span>{r}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
