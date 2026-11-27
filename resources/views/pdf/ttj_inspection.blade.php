<!DOCTYPE html>
<html lang="uz">
<head>
    <meta charset="UTF-8">
    <style>
        body { font-family: "DejaVu Sans", sans-serif; font-size: 11px; color: #1e293b; }
        h1 { font-size: 16px; color: #1e1b4b; border-bottom: 2px solid #4338ca; padding-bottom: 6px; }
        .box { border: 1px solid #cbd5e1; padding: 8px; margin-top: 8px; border-radius: 4px; }
        .label { font-weight: bold; color: #334155; }
        .photos img { width: 220px; margin: 6px 8px 6px 0; border: 1px solid #cbd5e1; }
    </style>
</head>
<body>
    <h1>TTJ (Talabalar turar joyi) Tekshiruv Hisoboti</h1>
    <div class="box">
        <div><span class="label">Kafedra:</span> {{ $inspection->department?->name_uz }}</div>
        <div><span class="label">O'quv yili / Oy:</span> {{ $inspection->academicYear?->name }} / {{ $inspection->month_number }}-oy</div>
        <div><span class="label">Sana:</span> {{ $inspection->inspection_date->format('Y-m-d') }}</div>
        <div><span class="label">TTJ / Xonalar:</span> {{ $inspection->dormitory_name }} ({{ $inspection->room_info ?? '-' }})</div>
        <div><span class="label">Mas'ul o'qituvchilar:</span> {{ $inspection->teacher1?->user?->name }}, {{ $inspection->teacher2?->user?->name }}</div>
        <div><span class="label">Holati:</span> {{ $inspection->status }}</div>
    </div>

    <div class="box">
        <div class="label">TTJ haqida ma'lumot:</div>
        <p>{{ $inspection->dormitory_details ?? '-' }}</p>
        <div class="label">Tekshiruv natijalari:</div>
        <p>{{ $inspection->results ?? '-' }}</p>
        <div class="label">Aniqlangan muammolar:</div>
        <p>{{ $inspection->problems ?? '-' }}</p>
        <div class="label">Takliflar:</div>
        <p>{{ $inspection->proposals ?? '-' }}</p>
    </div>

    @if(!empty($images))
        <div class="box photos">
            <div class="label">Tekshiruv fotosuratlari:</div><br>
            @foreach($images as $src)
                <img src="{{ $src }}" alt="TTJ photo">
            @endforeach
        </div>
    @endif
</body>
</html>
