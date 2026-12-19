import { EXTERNAL_LINK, GOOGLE_MAPS_URL, GOOGLE_WRITE_REVIEW_URL } from "@/lib/site";

/**
 * Links only. Scores and customer comments are read on Google, not copied here.
 */
export function Reviews() {
  return (
    <section className="section soft" id="reviews">
      <div className="wrap split">
        <h2>Customer reviews</h2>
        <div>
          <p className="muted">
            Read what customers say about DhobiXpert on Google, or share your own experience. Reviews are written by customers and shown on our Google Business profile.
          </p>
          <div className="reviews-actions">
            <a className="btn btn-line" href={GOOGLE_MAPS_URL} {...EXTERNAL_LINK}>
              Read Google Reviews
            </a>
            <a className="btn btn-orange" href={GOOGLE_WRITE_REVIEW_URL} {...EXTERNAL_LINK}>
              Write a Review
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
