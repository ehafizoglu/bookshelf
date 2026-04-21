import { ApiProperty } from "@nestjs/swagger";
import { IsString, MinLength } from "class-validator";

export class ScanIsbnDto {
  @ApiProperty()
  @IsString()
  @MinLength(10)
  isbn!: string;
}
