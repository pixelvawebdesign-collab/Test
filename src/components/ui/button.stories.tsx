import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Button } from "./button";
const meta={title:"UI/Button",component:Button,args:{children:"دکمه اصلی"},argTypes:{variant:{control:"inline-radio",options:["primary","secondary"]}}} satisfies Meta<typeof Button>;
export default meta;
type Story=StoryObj<typeof meta>;
export const Primary:Story={args:{variant:"primary"}};
export const Secondary:Story={args:{variant:"secondary",children:"دکمه ثانویه"}};
