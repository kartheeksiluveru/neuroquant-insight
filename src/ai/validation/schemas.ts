import { z } from "zod";

const boundedText = z.string().trim().max(4000);
const recordSchema = z
  .object({
    id: z.string().min(1).max(160),
    source_id: z.string().min(1).max(160).optional(),
    timestamp: z.string().datetime().optional(),
    entity_ids: z.array(z.string().min(1).max(160)).max(40).default([]),
    ticker: z.string().max(24).optional(),
    type: z.string().max(100).optional(),
    title: z.string().max(500).optional(),
    summary: boundedText.optional(),
    metadata: z.record(z.string(), z.unknown()).optional(),
  })
  .strict();

export const InfluenceReviewInputSchema = z
  .object({
    cycle_id: z.string().min(1).max(160),
    window_start: z.string().datetime(),
    window_end: z.string().datetime(),
    market_feed_records: z.array(recordSchema).max(1000).default([]),
    news_records: z.array(recordSchema).max(1000).default([]),
    entities: z
      .array(
        z
          .object({
            id: z.string().min(1).max(160),
            ticker: z.string().max(24).optional(),
            name: z.string().max(200).optional(),
          })
          .strict(),
      )
      .max(1000)
      .default([]),
    market_context: z.record(z.string(), z.unknown()).optional(),
  })
  .strict()
  .superRefine((value, ctx) => {
    if (Date.parse(value.window_end) < Date.parse(value.window_start))
      ctx.addIssue({
        code: "custom",
        path: ["window_end"],
        message: "window_end must not precede window_start",
      });
    const ids = [...value.market_feed_records, ...value.news_records].map((r) => r.id);
    if (new Set(ids).size !== ids.length)
      ctx.addIssue({
        code: "custom",
        path: [],
        message: "Record ids must be unique across feeds and news",
      });
  });

export const InfluenceReviewOutputSchema = z
  .object({
    cycle_id: z.string(),
    status: z.enum(["completed", "insufficient_evidence", "empty_input"]),
    entities: z
      .array(z.object({ id: z.string(), label: z.string(), entity_type: z.string() }).strict())
      .max(200),
    relationships: z
      .array(
        z
          .object({
            source_entity_id: z.string(),
            target_entity_id: z.string(),
            direction: z.enum(["positive", "negative", "neutral"]),
            evidence_type: z.enum([
              "observed_association",
              "reported_influence",
              "established_evidence",
            ]),
            explanation: z.string().max(2000),
            uncertainty: z.string().max(1000),
            source_refs: z.array(z.string()).max(40),
            timestamps: z.array(z.string().datetime()).max(40),
          })
          .strict(),
      )
      .max(300),
    insufficient_evidence: z.array(z.string().max(1000)).max(100),
    summary: z.string().max(4000),
  })
  .strict();

export const MasterAnalysisInputSchema = z
  .object({
    cycle_id: z.string().min(1).max(160),
    snapshot: z
      .object({
        cycle_id: z.string().min(1).max(160),
        snapshot_at: z.string().datetime(),
        stocks: z
          .array(
            z
              .object({
                symbol: z.string().min(1).max(24),
                name: z.string().max(200).optional(),
                price: z.number().finite().optional(),
                change: z.number().finite().optional(),
                change_percent: z.number().finite().optional(),
                volume: z.number().finite().nonnegative().optional(),
                metadata: z.record(z.string(), z.unknown()).optional(),
              })
              .strict(),
          )
          .max(1000),
        metadata: z.record(z.string(), z.unknown()).optional(),
      })
      .strict(),
    influence_review: InfluenceReviewOutputSchema,
    metadata: z.record(z.string(), z.unknown()).optional(),
  })
  .strict();

export const MasterAnalysisOutputSchema = z
  .object({
    cycle_id: z.string(),
    analyzed_at: z.string().datetime(),
    status: z.enum(["completed", "insufficient_information", "empty_input"]),
    overall_assessment: z.string().max(4000),
    stock_observations: z
      .array(
        z
          .object({
            symbol: z.string(),
            observation: z.string().max(2000),
            change_significance: z.enum(["significant", "notable", "limited", "unknown"]),
            evidence_refs: z.array(z.string()).max(40),
          })
          .strict(),
      )
      .max(200),
    relevant_relationships: z
      .array(
        z
          .object({
            relationship_index: z.number().int().nonnegative(),
            explanation: z.string().max(1500),
            evidence_refs: z.array(z.string()).max(40),
          })
          .strict(),
      )
      .max(200),
    market_conditions: z
      .array(
        z
          .object({ condition: z.string().max(1000), evidence_refs: z.array(z.string()).max(40) })
          .strict(),
      )
      .max(100),
    unusual_behaviour: z
      .array(
        z
          .object({ description: z.string().max(1200), evidence_refs: z.array(z.string()).max(40) })
          .strict(),
      )
      .max(100),
    missing_information: z.array(z.string().max(1000)).max(100),
  })
  .strict();

export type InfluenceReviewInput = z.infer<typeof InfluenceReviewInputSchema>;
export type InfluenceReviewOutput = z.infer<typeof InfluenceReviewOutputSchema>;
export type MasterAnalysisInput = z.infer<typeof MasterAnalysisInputSchema>;
export type MasterAnalysisOutput = z.infer<typeof MasterAnalysisOutputSchema>;
