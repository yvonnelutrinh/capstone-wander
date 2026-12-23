import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../../utils/api";
import "./Insight.scss";

const CLIENT_TIMEOUT_MS = 30000;

// Used if the server is unreachable or returns something unexpected.
const FALLBACK_PROVERB =
  "A wandering mind finds unseen paths; the journey within reveals the way forward.";

async function fetchProverb(insight) {
  try {
    const { data } = await api.post(
      "/insight",
      { insight },
      { timeout: CLIENT_TIMEOUT_MS }
    );
    if (data?.fallback) console.warn(`Proverb fallback used: ${data.reason}`);
    if (typeof data?.proverb === "string" && data.proverb.trim()) {
      return data.proverb.trim();
    }
    console.error("Unexpected server response", data);
  } catch (error) {
    console.error(`Error generating proverb: ${error.message}`);
  }
  return FALLBACK_PROVERB;
}

export default function Insight() {
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (event) => {
    event.preventDefault();
    const insight = event.target[0].value.trim();
    if (!insight || loading) return;

    setLoading(true);
    const proverb = await fetchProverb(insight);
    // encode so characters like "?" or "/" don't break the route
    navigate(`/end/${encodeURIComponent(proverb)}`);
  };

  return (
    <>
      <main className="insight">
        <form className="insight__form" onSubmit={handleSubmit}>
          <input type="text" maxLength={500} disabled={loading} />
          <button type="submit" className="insight__button" disabled={loading}>
            {loading ? (
              <span aria-live="polite">
                Thinking
                <span className="insight__dots" aria-hidden="true">
                  <span>.</span>
                  <span>.</span>
                  <span>.</span>
                </span>
              </span>
            ) : (
              "Submit"
            )}
          </button>
        </form>
      </main>
    </>
  );
}
