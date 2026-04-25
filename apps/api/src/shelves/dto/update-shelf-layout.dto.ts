import { ApiProperty } from "@nestjs/swagger";
import {
  ArrayNotEmpty,
  IsArray,
  IsInt,
  IsString,
  Max,
  Min,
  ValidateNested
} from "class-validator";
import { Type } from "class-transformer";

class ShelfPlacementDto {
  @ApiProperty()
  @IsString()
  userBookId!: string;

  @ApiProperty()
  @IsInt()
  @Min(1)
  @Max(10)
  row!: number;

  @ApiProperty()
  @IsInt()
  @Min(1)
  column!: number;

  @ApiProperty()
  @IsString()
  orientation!: "spine" | "cover";
}

export class UpdateShelfLayoutDto {
  @ApiProperty({ type: [ShelfPlacementDto] })
  @IsArray()
  @ArrayNotEmpty()
  @ValidateNested({ each: true })
  @Type(() => ShelfPlacementDto)
  placements!: ShelfPlacementDto[];
}
