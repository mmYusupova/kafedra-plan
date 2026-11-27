<!DOCTYPE html>
<html lang="uz">
<head>
    <meta charset="UTF-8">
    <style>
        body { font-family: "DejaVu Sans", sans-serif; font-size: 11px; color: #1e293b; }
        h1 { font-size: 16px; color: #1e1b4b; border-bottom: 2px solid #4338ca; padding-bottom: 6px; }
        table { width: 100%; border-collapse: collapse; margin-top: 12px; }
        th, td { border: 1px solid #cbd5e1; padding: 6px 8px; text-align: left; vertical-align: top; }
        th { background-color: #eef2ff; font-weight: bold; }
        .meta { color: #475569; font-size: 10px; margin-bottom: 8px; }
    </style>
</head>
<body>
    <h1>KafedraProfi — {{ $title }}</h1>
    <div class="meta">Yaratilgan sana: {{ now()->format('Y-m-d H:i') }}</div>
    <table>
        <thead>
            <tr>
                @foreach($headers as $header)
                    <th>{{ $header }}</th>
                @endforeach
            </tr>
        </thead>
        <tbody>
            @forelse($rows as $row)
                <tr>
                    @foreach($row as $cell)
                        <td>{{ $cell }}</td>
                    @endforeach
                </tr>
            @empty
                <tr><td colspan="{{ count($headers) }}">Ma'lumot topilmadi</td></tr>
            @endforelse
        </tbody>
    </table>
</body>
</html>
