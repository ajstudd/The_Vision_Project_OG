import cron from 'node-cron';
import database from '../config/database';
import { geminiService } from '../services/gemini.service';
import { Synapse } from '../types';

/**
 * Background job to generate summaries for synapses that don't have one
 */
export function startBackgroundJobs() {
  // Run every hour
  cron.schedule('0 * * * *', async () => {
    try {
      console.log('[CRON] Starting summary generation job...');

      const db = database.getDb();

      // Find synapses without summaries
      const synapsesWithoutSummary = await db
        .collection<Synapse>('synapses')
        .find({
          $or: [{ summary: { $exists: false } }, { summary: '' }],
        })
        .limit(10) // Process 10 at a time to avoid overload
        .toArray();

      if (synapsesWithoutSummary.length === 0) {
        console.log('[CRON] No synapses need summaries');
        return;
      }

      console.log(`[CRON] Generating summaries for ${synapsesWithoutSummary.length} synapses`);

      // Generate summaries in parallel
      await Promise.allSettled(
        synapsesWithoutSummary.map(async (synapse) => {
          try {
            const summary = await geminiService.generateSummary(synapse.content);

            await db.collection<Synapse>('synapses').updateOne(
              { _id: synapse._id },
              {
                $set: {
                  summary,
                  updatedAt: new Date(),
                },
              }
            );

            console.log(`[CRON] Generated summary for synapse ${synapse._id}`);
          } catch (error) {
            console.error(`[CRON] Failed to generate summary for ${synapse._id}:`, error);
          }
        })
      );

      console.log('[CRON] Summary generation job completed');
    } catch (error) {
      console.error('[CRON] Background job error:', error);
    }
  });

  console.log('✓ Background jobs started');
}
