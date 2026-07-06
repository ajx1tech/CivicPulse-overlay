export type ReportCategory = 'pothole' | 'streetlight' | 'garbage' | 'water' | 'other';

export type ReportClassification = {
  id: string;
  category: ReportCategory;
  severity: 1 | 2 | 3 | 4 | 5;
  department: string;
  summary: string;
  predictedResolutionDays?: number;
};

export type SubmitReportInput = {
  description: string;
  photo?: File | null;
  lat: number;
  lng: number;
};

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8000';

// Expected backend contract (FastAPI, built in the next step):
// POST {API_BASE_URL}/reports  — multipart/form-data
//   fields: description (string), photo (file, optional), lat (number), lng (number)
// -> 200 JSON: ReportClassification
export async function submitReport(input: SubmitReportInput): Promise<ReportClassification> {
  const formData = new FormData();
  formData.append('description', input.description);
  formData.append('lat', String(input.lat));
  formData.append('lng', String(input.lng));
  if (input.photo) {
    formData.append('photo', input.photo);
  }

  const response = await fetch(`${API_BASE_URL}/reports`, {
    method: 'POST',
    body: formData,
  });

  if (!response.ok) {
    const message = await response.text().catch(() => '');
    throw new Error(message || `Report submission failed (${response.status})`);
  }

  return response.json();
}
