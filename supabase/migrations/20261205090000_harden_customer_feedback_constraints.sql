-- Keep customer feedback within the limits enforced by the submission endpoint.
-- Existing production rows were checked before adding these constraints.
ALTER TABLE public.customer_feedback
  ADD CONSTRAINT customer_feedback_comment_length_check
  CHECK (comment IS NULL OR char_length(comment) <= 1200);

-- A review cannot enter the public moderation pipeline unless the customer opted in.
ALTER TABLE public.customer_feedback
  ADD CONSTRAINT customer_feedback_public_consent_status_check
  CHECK (
    public_display_consent = true
    OR publication_status NOT IN ('pending', 'approved')
  );
