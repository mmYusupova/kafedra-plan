<!DOCTYPE html>
<html lang="uz">
<head>
    <meta charset="UTF-8">
    <style>
        body { font-family: "DejaVu Sans", sans-serif; font-size: 11px; color: #1e293b; }
        h1 { font-size: 16px; color: #1e1b4b; text-align: center; border-bottom: 2px solid #4338ca; padding-bottom: 6px; }
        table { width: 100%; border-collapse: collapse; margin-top: 10px; }
        th, td { border: 1px solid #cbd5e1; padding: 6px; text-align: left; }
        th { background-color: #eef2ff; }
    </style>
</head>
<body>
    <h1>KAFEDRA YIG'ILISHI BAYONNOMASI</h1>
    <p><strong>Kafedra:</strong> {{ $meeting->department?->name_uz }}</p>
    <p><strong>Mavzu:</strong> {{ $meeting->title }}</p>
    <p><strong>Sana va joy:</strong> {{ $meeting->meeting_datetime->format('Y-m-d H:i') }} — {{ $meeting->location ?? '-' }}</p>

    <h3>Kun tartibi:</h3>
    <ol>
        @foreach($meeting->agenda ?? [] as $item)
            <li>{{ $item }}</li>
        @endforeach
    </ol>

    <h3>Qatnashuvchilar:</h3>
    <p>{{ implode(', ', $meeting->participants ?? []) ?: '-' }}</p>

    <h3>Bayonnoma matni:</h3>
    <p>{{ $meeting->minutes?->minutes_text ?? '-' }}</p>

    <h3>Qabul qilingan qarorlar:</h3>
    <table>
        <thead>
            <tr>
                <th>#</th>
                <th>Qaror</th>
                <th>Mas'ul shaxs</th>
                <th>Muddat</th>
            </tr>
        </thead>
        <tbody>
            @forelse($meeting->minutes?->decisions ?? [] as $idx => $d)
                <tr>
                    <td>{{ $idx + 1 }}</td>
                    <td>{{ $d['decision'] ?? '' }}</td>
                    <td>{{ isset($d['responsible_teacher_id']) ? ($teachersById[$d['responsible_teacher_id']]->user->name ?? '-') : '-' }}</td>
                    <td>{{ $d['due_date'] ?? '-' }}</td>
                </tr>
            @empty
                <tr><td colspan="4">Qarorlar kiritilmagan</td></tr>
            @endforelse
        </tbody>
    </table>
</body>
</html>
