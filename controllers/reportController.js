const db = require('../config/db');

// ── GET /api/reports/internships ─────────────────────────────────────────────
const getReportData = async (req, res) => {
    try {
        const { company, domain, duration, status, mode, paid, year, division, class: cls } = req.query;

        let conditions = ['1=1'];
        let params = [];

        if (company)  { conditions.push('i.company_name LIKE ?'); params.push(`%${company}%`); }
        if (domain)   { conditions.push('i.domain LIKE ?');        params.push(`%${domain}%`); }
        if (duration) { conditions.push('i.duration = ?');          params.push(duration); }
        if (status)   { conditions.push('a.status = ?');            params.push(status); }
        if (mode)     { conditions.push('i.mode = ?');              params.push(mode); }
        if (paid)     { conditions.push('i.paid_status = ?');        params.push(paid.toLowerCase()); }
        if (year)     { conditions.push('YEAR(COALESCE(i.start_date, a.applied_at)) = ?'); params.push(parseInt(year)); }
        if (division) { conditions.push('a.division = ?');           params.push(division); }
        if (cls)      { conditions.push('a.class = ?');              params.push(cls); }

        const whereClause = conditions.join(' AND ');

        const mainSQL = `
            SELECT
                COALESCE(a.division, s.branch, '—')   AS division,
                u_s.name                               AS student_name,
                s.roll_number,
                COALESCE(a.class, s.year, '—')         AS class,
                u_f.name                               AS faculty_mentor,
                i.company_name,
                COALESCE(i.company_mentor, '—')        AS company_mentor,
                COALESCE(i.domain, i.title, '—')       AS domain,
                i.start_date,
                i.end_date,
                COALESCE(i.duration, '—')              AS duration,
                a.offer_letter,
                COALESCE(a.completion_letter, NULL)    AS completion_letter,
                i.mode,
                i.paid_status,
                a.status,
                YEAR(COALESCE(i.start_date, a.applied_at)) AS year
            FROM applications a
            JOIN students   s   ON a.student_id   = s.student_id
            JOIN users      u_s ON s.user_id       = u_s.user_id
            JOIN internships i  ON a.internship_id = i.internship_id
            JOIN faculty    f   ON i.faculty_id    = f.faculty_id
            JOIN users      u_f ON f.user_id       = u_f.user_id
            WHERE ${whereClause}
            ORDER BY a.applied_at DESC
        `;

        const [rows] = await db.execute(mainSQL, params);

        // Build analytics
        const analytics = {
            modeDistribution:   {},
            paidUnpaid:         { Paid: 0, Unpaid: 0 },
            yearWise:           {},
            durationWise:       {},
            statusDistribution: {}
        };

        rows.forEach(row => {
            const modeLabel = row.mode ? row.mode.charAt(0).toUpperCase() + row.mode.slice(1) : 'Unknown';
            analytics.modeDistribution[modeLabel] = (analytics.modeDistribution[modeLabel] || 0) + 1;

            if (row.paid_status === 'paid') analytics.paidUnpaid.Paid++;
            else analytics.paidUnpaid.Unpaid++;

            const yr = row.year ? String(row.year) : 'Unknown';
            analytics.yearWise[yr] = (analytics.yearWise[yr] || 0) + 1;

            const dur = row.duration || 'Unknown';
            analytics.durationWise[dur] = (analytics.durationWise[dur] || 0) + 1;

            const st = row.status ? row.status.charAt(0).toUpperCase() + row.status.slice(1).replace(/_/g, ' ') : 'Unknown';
            analytics.statusDistribution[st] = (analytics.statusDistribution[st] || 0) + 1;
        });

        analytics.yearWise = Object.fromEntries(
            Object.entries(analytics.yearWise).sort(([a], [b]) => Number(a) - Number(b))
        );

        return res.json({ success: true, total: rows.length, tableData: rows, analytics });
    } catch (err) {
        console.error('Report error:', err);
        return res.status(500).json({ success: false, message: 'Failed to generate report: ' + err.message });
    }
};

// ── GET /api/reports/filter-options ─────────────────────────────────────────
const getFilterOptions = async (req, res) => {
    try {
        const [companies] = await db.execute('SELECT DISTINCT company_name FROM internships ORDER BY company_name');
        const [durations] = await db.execute('SELECT DISTINCT duration FROM internships WHERE duration IS NOT NULL AND duration != "" ORDER BY duration');
        const [years]     = await db.execute('SELECT DISTINCT YEAR(COALESCE(start_date, created_at)) AS yr FROM internships WHERE YEAR(COALESCE(start_date, created_at)) IS NOT NULL ORDER BY yr DESC');
        const [domains]   = await db.execute('SELECT DISTINCT COALESCE(domain, title) AS domain FROM internships WHERE domain IS NOT NULL OR title IS NOT NULL ORDER BY domain');
        const [divisions] = await db.execute('SELECT DISTINCT division FROM applications WHERE division IS NOT NULL AND division != "" ORDER BY division');
        const [classes]   = await db.execute('SELECT DISTINCT class FROM applications WHERE class IS NOT NULL AND class != "" ORDER BY class');

        return res.json({
            success:   true,
            companies: companies.map(r => r.company_name),
            durations: durations.map(r => r.duration),
            years:     years.map(r => r.yr),
            domains:   domains.map(r => r.domain),
            divisions: divisions.map(r => r.division),
            classes:   classes.map(r => r.class)
        });
    } catch (err) {
        console.error('Filter options error:', err);
        return res.status(500).json({ success: false, message: 'Failed to fetch filter options: ' + err.message });
    }
};

module.exports = { getReportData, getFilterOptions };
