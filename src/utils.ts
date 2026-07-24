import { format, parse, isAfter, isBefore, addDays, differenceInDays, isWithinInterval } from "date-fns";
import * as XLSX from "xlsx";
import { RFIData, DateRange } from "./types";

export const parseExcelDate = (value: any): Date | null => {
  if (!value) return null;
  
  // Handle Excel Serial Number
  if (typeof value === "number") {
    return new Date((value - 25569) * 86400 * 1000);
  }
  
  // Handle string dates
  if (typeof value === "string") {
    const d = new Date(value);
    return isNaN(d.getTime()) ? null : d;
  }
  
  if (value instanceof Date) return value;
  
  return null;
};

export const formatDisplayDate = (date: Date | string | null): string => {
  if (!date) return "-";
  try {
    const d = typeof date === "string" ? new Date(date) : date;
    if (!d || isNaN(d.getTime())) return String(date);
    return format(d, "yyyy-MM-dd");
  } catch {
    return String(date);
  }
};

export const getInitialDateRange = (data: RFIData[]): DateRange => {
  if (data.length === 0) return { start: "", end: "" };
  
  const dates = data
    .map(d => typeof d.접수일 === 'string' ? new Date(d.접수일) : d.접수일)
    .filter((d): d is Date => d !== null && !isNaN(d.getTime()))
    .map(d => d.getTime());

  if (dates.length === 0) return { start: "", end: "" };

  const minDate = new Date(Math.min(...dates));
  const maxDate = new Date(Math.max(...dates));

  return {
    start: format(minDate, "yyyy-MM-dd"),
    end: format(maxDate, "yyyy-MM-dd")
  };
};

export const getUniqueValues = (data: RFIData[], key: keyof RFIData): string[] => {
  const values = data.map(item => String(item[key] || ""));
  return Array.from(new Set(values)).filter(Boolean).sort();
};

export const fetchGoogleSheetData = async (sheetId: string, sheetName: string): Promise<RFIData[]> => {
  const url = `https://docs.google.com/spreadsheets/d/${sheetId}/tq?&sheet=${encodeURIComponent(sheetName)}&tq=select *`;
  const response = await fetch(url);
  const text = await response.text();
  
  // The response is wrapped in google.visualization.Query.setResponse(...)
  const match = text.match(/google\.visualization\.Query\.setResponse\((.*)\);/);
  if (!match) throw new Error("Invalid Google Sheets response format");
  
  const json = JSON.parse(match[1]);
  const table = json.table;
  const cols = table.cols.map((col: any) => col.label);
  
  return table.rows.map((row: any) => {
    const obj: any = {};
    row.c.forEach((cell: any, i: number) => {
      const colName = cols[i];
      if (colName) {
        let val = cell ? cell.v : null;
        
        // Handle specific column mapping and parsing
        if (colName === "접수일" || colName === "회신기한") {
          // Google Sheets dates in /tq often come as "Date(year, month, day)"
          if (typeof val === 'string' && val.startsWith('Date(')) {
            const dateMatch = val.match(/Date\((\d+),(\d+),(\d+)\)/);
            if (dateMatch) {
              val = new Date(parseInt(dateMatch[1]), parseInt(dateMatch[2]), parseInt(dateMatch[3]));
            }
          } else {
            val = parseExcelDate(val);
          }
        } else if (colName === "소요일수" || colName === "수정횟수") {
          val = Number(val) || 0;
        }
        
        obj[colName] = val;
      }
    });
    
    // Ensure all required fields exist even if null in sheet
    return {
      질의ID: String(obj["질의ID"] || ""),
      접수일: obj["접수일"],
      회신기한: obj["회신기한"],
      고객코드: String(obj["고객코드"] || ""),
      국가: String(obj["국가"] || "기타"),
      대상체계: String(obj["대상체계"] || "미분류"),
      질의유형: String(obj["질의유형"] || ""),
      담당부서: String(obj["담당부서"] || ""),
      처리상태: String(obj["처리상태"] || ""),
      EL검토여부: String(obj["EL검토여부"] || "N"),
      보안등급: String(obj["보안등급"] || ""),
      소요일수: Number(obj["소요일수"]) || 0,
      수정횟수: Number(obj["수정횟수"]) || 0,
    } as RFIData;
  });
};

export const processRFIExcel = (file: File): Promise<RFIData[]> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = new Uint8Array(e.target?.result as ArrayBuffer);
        const workbook = XLSX.read(data, { type: "array" });
        const firstSheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[firstSheetName];
        const jsonData = XLSX.utils.sheet_to_json(worksheet) as any[];

        const processedData: RFIData[] = jsonData.map((row) => ({
          질의ID: String(row["질의ID"] || ""),
          접수일: parseExcelDate(row["접수일"]),
          회신기한: parseExcelDate(row["회신기한"]),
          고객코드: String(row["고객코드"] || ""),
          국가: String(row["국가"] || "기타"),
          대상체계: String(row["대상체계"] || "미분류"),
          질의유형: String(row["질의유형"] || ""),
          담당부서: String(row["담당부서"] || ""),
          처리상태: String(row["처리상태"] || ""),
          EL검토여부: String(row["EL검토여부"] || "N"),
          보안등급: String(row["보안등급"] || ""),
          소요일수: Number(row["소요일수"]) || 0,
          수정횟수: Number(row["수정횟수"]) || 0,
        }));

        resolve(processedData);
      } catch (error) {
        reject(error);
      }
    };
    reader.onerror = (error) => reject(error);
    reader.readAsArrayBuffer(file);
  });
};
