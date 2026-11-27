<?php

namespace App\Services;

use Dompdf\Dompdf;
use Dompdf\Options;
use Symfony\Component\HttpFoundation\Response;

class PdfReportService
{
    public function renderView(string $view, array $data, string $filename): Response
    {
        $html = view($view, $data)->render();

        $options = new Options();
        $options->set('defaultFont', 'DejaVu Sans');
        $options->set('isRemoteEnabled', false);
        $options->set('isHtml5ParserEnabled', true);

        $dompdf = new Dompdf($options);
        $dompdf->loadHtml($html, 'UTF-8');
        $dompdf->setPaper('A4', 'portrait');
        $dompdf->render();

        return response($dompdf->output(), 200, [
            'Content-Type' => 'application/pdf',
            'Content-Disposition' => 'attachment; filename="'.$filename.'"',
        ]);
    }

    /**
     * Convert a private storage image path into a base64 data URI for Dompdf.
     */
    public function imageToDataUri(string $storageRelativePath): ?string
    {
        $fullPath = storage_path('app/private/'.$storageRelativePath);
        if (! is_file($fullPath)) {
            return null;
        }

        $mime = mime_content_type($fullPath) ?: 'image/jpeg';
        $data = base64_encode((string) file_get_contents($fullPath));

        return "data:{$mime};base64,{$data}";
    }
}
