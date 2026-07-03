import { ApiProperty } from "@nestjs/swagger";
import { IsInt, IsString, Max, Min } from "class-validator";

export class PurchaseWishlistItemDto {
  @ApiProperty()
  @IsString()
  shelfId!: string;

  @ApiProperty()
  @IsInt()
  @Min(1)
  @Max(10)
  row!: number;

  @ApiProperty()
  @IsInt()
  @Min(1)
  @Max(20)
  column!: number;
}
