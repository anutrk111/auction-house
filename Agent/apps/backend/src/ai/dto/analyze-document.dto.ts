import { IsUUID } from 'class-validator';

export class AnalyzeDocumentDto {
  @IsUUID()
  propertyId: string;
}
