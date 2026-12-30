import { DatabaseAdapter } from '../../db/database.js';

export interface ActivityRow {
  id: number;
  module: string;
  action: string;
  detail: string;
  severity: string;
  created_at: string;
}

export class SystemRepository {
  constructor(private readonly db: DatabaseAdapter) {}

  logActivity(
    module: 'Smart Lift' | 'Rotary Parking' | 'System' | 'Safety',
    action: string,
    detail: string,
    severity: 'info' | 'success' | 'warning' | 'emergency' = 'info'
  ): void {
    this.db.run(
      'INSERT INTO system_activity (module, action, detail, severity, created_at) VALUES (?, ?, ?, ?, ?)',
      module,
      action,
      detail,
      severity,
      new Date().toISOString()
    );
  }

  getRecentActivities(limit = 30): ActivityRow[] {
    return this.db.all<ActivityRow>(
      'SELECT id, module, action, detail, severity, created_at FROM system_activity ORDER BY id DESC LIMIT ?',
      limit
    );
  }
}
