import { formatArticleDate, formatRelativeTime } from "@/lib/date";

type Props = {
  /** Timestamp ISO dari Sanity. */
  date?: string;
  className?: string;
};

/** "28 Agustus 2026 | 12 jam lalu" */
export default function ArticleDate({ date, className = "" }: Props) {
  if (!date) return null;

  return (
    <p className={`text-xs text-secondary ${className}`}>
      <time dateTime={date}>{formatArticleDate(date)}</time>
      <span aria-hidden="true" className="mx-1.5 text-secondary/40">
        |
      </span>
      <span>{formatRelativeTime(date)}</span>
    </p>
  );
}
