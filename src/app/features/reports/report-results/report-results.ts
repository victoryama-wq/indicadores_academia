import { ChangeDetectionStrategy, Component, input, output, TemplateRef } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { Indicator, Query } from '../../../core/reporting/report-breakdown';

export type MetricKey = Indicator | 'docentes';
export const deliveryLabels = {
  personas: 'Estudiantes únicos',
  calificada: 'Entregas calificadas',
  pendiente: 'Entregas pendientes',
  recibida: 'Avance de calificación',
} as const;
export interface ReportMetric {
  key: MetricKey;
  label: string;
  value: number | string;
  hint: string;
  bookHint?: string;
  enabled: boolean;
  expanded?: boolean;
  testId?: string;
}

@Component({
  selector: 'app-report-results',
  imports: [NgTemplateOutlet],
  templateUrl: './report-results.html',
  styleUrl: './report-results.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ReportResults {
  readonly query = input.required<Query>();
  readonly metrics = input.required<readonly ReportMetric[]>();
  readonly title = input.required<string>();
  readonly description = input.required<string>();
  readonly columns = input.required<readonly string[]>();
  readonly body = input.required<TemplateRef<unknown>>();
  readonly empty = input(false);
  readonly metricSelected = output<MetricKey>();
}
