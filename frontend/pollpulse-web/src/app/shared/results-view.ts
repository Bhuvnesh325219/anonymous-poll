import { Component, input } from '@angular/core';
import { QuestionResultsView } from '../core/models/participant.model';

/** Renders a question's aggregate: bar chart (SINGLE/MULTI), average (RATING), word cloud (OPEN). */
@Component({
  selector: 'app-results-view',
  template: `
    @if (results(); as r) {
      @switch (r.type) {
        @case ('RATING') {
          @if (!r.ratingCount || r.average === null) {
            <p class="muted">No ratings yet.</p>
          } @else {
            <div class="rating-big">{{ r.average }}</div>
            <p class="muted">average · {{ r.ratingCount }} rating(s)</p>
          }
        }
        @case ('OPEN') {
          @if (!r.words || r.words.length === 0) {
            <p class="muted">No responses yet.</p>
          } @else {
            <div class="wordcloud">
              @for (w of r.words; track w.word) {
                <span class="word" [style.font-size.rem]="wordSize(w.count, r.words![0].count)">
                  {{ w.word }}
                </span>
              }
            </div>
          }
        }
        @default {
          @if (r.totalResponders === 0 || !r.options) {
            <p class="muted">No responses yet.</p>
          } @else {
            <div class="bars">
              @for (o of r.options; track o.optionId) {
                <div class="bar-row">
                  <div class="bar-label">
                    <span>{{ o.text }}</span>
                    <span class="muted">{{ o.count }} · {{ o.percentage }}%</span>
                  </div>
                  <div class="bar-track">
                    <div class="bar-fill" [style.width.%]="o.percentage"></div>
                  </div>
                </div>
              }
            </div>
            <p class="muted total">{{ r.totalResponders }} responder(s)</p>
          }
        }
      }
    }
  `,
  styles: [
    `
      .bars {
        display: flex;
        flex-direction: column;
        gap: 0.7rem;
      }
      .bar-label {
        display: flex;
        justify-content: space-between;
        font-size: 0.9rem;
        margin-bottom: 0.25rem;
      }
      .bar-track {
        height: 12px;
        background: #eef2ff;
        border-radius: 999px;
        overflow: hidden;
      }
      .bar-fill {
        height: 100%;
        background: var(--primary);
        border-radius: 999px;
        transition: width 0.4s ease;
        min-width: 2px;
      }
      .total {
        margin: 0.8rem 0 0;
      }
      .rating-big {
        font-size: 3.5rem;
        font-weight: 700;
        color: var(--primary);
        line-height: 1;
      }
      .wordcloud {
        display: flex;
        flex-wrap: wrap;
        gap: 0.4rem 0.9rem;
        align-items: center;
        padding: 0.5rem 0;
      }
      .word {
        font-weight: 700;
        color: var(--primary);
        line-height: 1.1;
      }
      .word:nth-child(even) {
        color: #0ea5e9;
      }
      .word:nth-child(3n) {
        color: #8b5cf6;
      }
    `,
  ],
})
export class ResultsView {
  readonly results = input<QuestionResultsView | null>(null);

  wordSize(count: number, max: number): number {
    const min = 0.9;
    const maxSize = 2.6;
    return max <= 0 ? min : min + (maxSize - min) * (count / max);
  }
}
