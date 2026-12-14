import { Radio, type RadioGroupProps } from 'antd';
import {useDict} from "@ui/components/base-dict/hooks";


export interface IProps extends RadioGroupProps {
  dictLabel: string; // 字典分组编码
  transValue?: (v: any) => any; // value类型转换
}

/**
 * @author xu.pengfei
 * @date 2020/12/27
 */
export default function DictDataRadio({ dictLabel, transValue, ...props }: IProps) {
  const {options} = useDict(dictLabel, transValue)
  return (
    <Radio.Group options={options} optionType="button" buttonStyle="solid" {...props} />
  );
}
