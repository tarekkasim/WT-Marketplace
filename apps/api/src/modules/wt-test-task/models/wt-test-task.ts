import { model } from "@medusajs/framework/utils"

export default model.define("wt_test_task", {
  id: model.id().primaryKey(),
  title: model.text(),
  category: model.text(),
  city: model.text(),
  amount: model.number(),
  description: model.text(),
})
