import { Component, computed, input } from '@angular/core';

/** Small inline spinner. Inherits `currentColor`, so it matches its surrounding text/button. */
@Component({
  selector: 'app-spinner',
  template: `
    <span
      class="spinner"
      [style.width.px]="size()"
      [style.height.px]="size()"
      [style.border-width.px]="border()"
    ></span>
  `,
  styles: [
    `
      .spinner {
        display: inline-block;
        box-sizing: border-box;
        border-radius: 50%;
        border-style: solid;
        border-color: currentColor;
        border-right-color: transparent;
        animation: spin 0.6s linear infinite;
        vertical-align: middle;
      }
      @keyframes spin {
        to {
          transform: rotate(360deg);
        }
      }
    `,
  ],
})
export class Spinner {
  readonly size = input(16);
  readonly border = computed(() => Math.max(2, Math.round(this.size() / 8)));
}
