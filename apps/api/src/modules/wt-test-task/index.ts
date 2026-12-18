import { Module } from "@medusajs/framework/utils"
import WtTestTaskService from "./service"

export const WT_TEST_TASK_MODULE = "wtTestTask"
export default Module(WT_TEST_TASK_MODULE, { service: WtTestTaskService })
